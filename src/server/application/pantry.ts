import { and, eq, gt, inArray, sql } from 'drizzle-orm';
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
  // stays sealed.
  async function openOne(original: Item, opening: Opening): Promise<Item> {
    const photoId = original.photoId ? await copyPhoto(original.photoId) : null;
    const now = new Date().toISOString();
    const opened = {
      ...original,
      ...opening,
      quantity: 1,
      photoId,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    try {
      await db.batch([
        db
          .update(items)
          // Decrements the stored Quantity, not the one read before, so two Openings both count.
          .set({ quantity: sql`${items.quantity} - 1`, updatedAt: now })
          .where(and(eq(items.id, original.id), gt(items.quantity, 1))),
        db.insert(items).values(opened),
      ]);
    } catch (error) {
      if (photoId) {
        // A failed cleanup must not hide why the split failed.
        await PHOTOS.delete(photoId).catch(() => undefined);
      }
      throw error;
    }
    return opened;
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
      return existing.quantity === 1 ? set(id, opening) : openOne(existing, opening);
    },

    remove: async (id: string) => {
      const item = (await db.delete(items).where(eq(items.id, id)).returning())[0];
      if (item?.photoId) {
        await PHOTOS.delete(item.photoId);
      }
      return item;
    },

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
        await PHOTOS.delete(photoId);
        return undefined;
      }
      if (existing.photoId) {
        await PHOTOS.delete(existing.photoId);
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
        await PHOTOS.delete(existing.photoId);
      }
      return item;
    },

    readPhoto: (photoId: string) => PHOTOS.get(photoId),
  };
}
