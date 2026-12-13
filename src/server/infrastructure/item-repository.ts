import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { Opening } from '../../shared/expiration';
import type { Item, ItemInput } from '../../shared/schemas/items';
import { items } from './schema';

export function itemRepository(database: D1Database) {
  const db = drizzle(database);
  return {
    list: (): Promise<Array<Item>> => db.select().from(items),

    withExpirationDates: (dates: Array<string>) =>
      db
        .select({ name: items.name, expirationDate: items.expirationDate })
        .from(items)
        .where(inArray(items.expirationDate, dates)),

    find: async (id: string): Promise<Item | undefined> =>
      (await db.select().from(items).where(eq(items.id, id)))[0],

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

    update: async (id: string, changes: Partial<ItemInput & Pick<Item, 'photoId'>>) =>
      (
        await db
          .update(items)
          .set({ ...changes, updatedAt: new Date().toISOString() })
          .where(eq(items.id, id))
          .returning()
      )[0],

    // Splits one unit off `original` as a new opened Item; the rest stays sealed.
    openOne: async (original: Item, opening: Opening, photoId: string | null): Promise<Item> => {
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
      await db.batch([
        db
          .update(items)
          // Decrements the stored Quantity, not the one read before, so two Openings both count.
          .set({ quantity: sql`${items.quantity} - 1`, updatedAt: now })
          .where(and(eq(items.id, original.id), gt(items.quantity, 1))),
        db.insert(items).values(opened),
      ]);
      return opened;
    },

    remove: async (id: string) => (await db.delete(items).where(eq(items.id, id)).returning())[0],
  };
}
