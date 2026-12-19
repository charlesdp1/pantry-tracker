import { and, eq, getTableColumns, gt, inArray, lte, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { Opening } from '../../shared/expiration';
import type { Item, ItemInput } from '../../shared/schemas/items';
import type { Bindings } from '../bindings';
import { items } from '../infrastructure/schema';

// Each Item owns its Photo, which goes away with it: only this module touches R2, so no caller can
// leave a Photo behind or share one between Items.
export function pantry({ DB, PHOTOS }: Pick<Bindings, 'DB' | 'PHOTOS'>) {
  const db = drizzle(DB);

  const find = async (id: string): Promise<Item | undefined> =>
    (await db.select().from(items).where(eq(items.id, id)))[0];

  const set = async (id: string, changes: Partial<ItemInput & Pick<Item, 'photoId'>>) =>
    (
      await db
        .update(items)
        .set({ ...changes, updatedAt: new Date().toISOString() })
        .where(eq(items.id, id))
        .returning()
    )[0];

  // Called once no Item points at the Photo: a Photo left behind in R2 is harmless, while a failure
  // here would report a change that was saved as failed.
  const discardPhoto = (photoId: string) => PHOTOS.delete(photoId).catch(() => undefined);

  async function copyPhoto(photoId: string) {
    const original = await PHOTOS.get(photoId);
    if (!original) {
      return null;
    }
    const copyId = crypto.randomUUID();
    await PHOTOS.put(copyId, original.body, { httpMetadata: original.httpMetadata });
    return copyId;
  }

  // Splits one unit off `original` as a new opened Item, with its own copy of the Photo; the rest
  // stays sealed. Undefined when the Item no longer holds several units.
  async function openOne(original: Item, opening: Opening): Promise<Item | undefined> {
    const photoId = original.photoId ? await copyPhoto(original.photoId) : null;
    const now = new Date().toISOString();
    // Both statements check the stored Quantity, not the one read before: when another Opening took
    // the second-to-last unit meanwhile, neither runs, rather than splitting off a unit that is gone.
    const holdsSeveral = and(eq(items.id, original.id), gt(items.quantity, 1));
    let opened: Item | undefined;
    try {
      [[opened]] = await db.batch([
        db
          .insert(items)
          .select(
            db
              .select({
                ...getTableColumns(items),
                id: sql<string>`${crypto.randomUUID()}`.as('id'),
                openedAt: sql<string>`${opening.openedAt}`.as('opened_at'),
                expirationDate: sql<string>`${opening.expirationDate}`.as('expiration_date'),
                quantity: sql<number>`1`.as('quantity'),
                photoId: sql<string | null>`${photoId}`.as('photo_id'),
                createdAt: sql<string>`${now}`.as('created_at'),
                updatedAt: sql<string>`${now}`.as('updated_at'),
              })
              .from(items)
              .where(holdsSeveral),
          )
          .returning(),
        db
          .update(items)
          .set({ quantity: sql`${items.quantity} - 1`, updatedAt: now })
          .where(holdsSeveral),
      ]);
    } catch (error) {
      if (photoId) {
        // A failed cleanup must not hide why the split failed.
        await discardPhoto(photoId);
      }
      throw error;
    }
    if (!opened && photoId) {
      await discardPhoto(photoId);
    }
    return opened;
  }

  async function remove(id: string, condition = eq(items.id, id)) {
    const item = (await db.delete(items).where(condition).returning())[0];
    if (item?.photoId) {
      await discardPhoto(item.photoId);
    }
    return item;
  }

  return {
    list: (): Promise<Array<Item>> => db.select().from(items),

    withExpirationDates: (dates: Array<string>) =>
      db
        .select({ name: items.name, expirationDate: items.expirationDate })
        .from(items)
        .where(inArray(items.expirationDate, dates)),

    create: async (input: ItemInput): Promise<Item> => {
      const now = new Date().toISOString();
      const item = {
        ...input,
        storedAt: input.storedAt ?? now.slice(0, 10),
        openedAt: input.openedAt ?? null,
        quantity: input.quantity ?? 1,
        id: crypto.randomUUID(),
        photoId: null,
        createdAt: now,
        updatedAt: now,
      };
      await db.insert(items).values(item);
      return item;
    },

    update: (id: string, input: ItemInput) => set(id, input),

    // Opening an Item holding several units opens only one of them (see Opening in GLOSSARY.md).
    open: async (id: string, opening: Opening) => {
      const existing = await find(id);
      if (!existing) {
        return undefined;
      }
      const split = existing.quantity > 1 ? await openOne(existing, opening) : undefined;
      // A split that finds a single unit left opens it in place.
      return split ?? set(id, opening);
    },

    // Using an Item takes one unit; using the last one removes it (see Using in GLOSSARY.md). Null
    // once used up, undefined when not found.
    use: async (id: string): Promise<Item | null | undefined> => {
      // Both statements check the stored Quantity, so two Usings that race take two units.
      const [left] = await db
        .update(items)
        .set({ quantity: sql`${items.quantity} - 1`, updatedAt: new Date().toISOString() })
        .where(and(eq(items.id, id), gt(items.quantity, 1)))
        .returning();
      if (left) {
        return left;
      }
      return (await remove(id, and(eq(items.id, id), lte(items.quantity, 1)))) ? null : undefined;
    },

    remove: (id: string) => remove(id),

    // A Photo id never gets new content: replacing a Photo creates a new id.
    setPhoto: async (id: string, body: ReadableStream, contentType: string) => {
      const existing = await find(id);
      if (!existing) {
        return undefined;
      }
      const photoId = crypto.randomUUID();
      await PHOTOS.put(photoId, body, { httpMetadata: { contentType } });
      const item = await set(id, { photoId });
      if (!item) {
        await discardPhoto(photoId);
        return undefined;
      }
      if (existing.photoId) {
        await discardPhoto(existing.photoId);
      }
      return item;
    },

    removePhoto: async (id: string) => {
      const existing = await find(id);
      if (!existing) {
        return undefined;
      }
      const item = await set(id, { photoId: null });
      if (existing.photoId) {
        await discardPhoto(existing.photoId);
      }
      return item;
    },

    readPhoto: (photoId: string) => PHOTOS.get(photoId),
  };
}
