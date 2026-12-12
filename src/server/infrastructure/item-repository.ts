import { eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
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

    remove: async (id: string) => (await db.delete(items).where(eq(items.id, id)).returning())[0],
  };
}
