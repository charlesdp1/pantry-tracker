import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import type { PushSubscriptionInput } from '../../shared/schemas/reminders';
import { pushSubscriptions } from './schema';

const toInput = (row: typeof pushSubscriptions.$inferSelect): PushSubscriptionInput => ({
  endpoint: row.endpoint,
  keys: { p256dh: row.p256dh, auth: row.auth },
});

export function pushSubscriptionRepository(database: D1Database) {
  const db = drizzle(database);
  return {
    list: async () => (await db.select().from(pushSubscriptions)).map(toInput),

    find: async (endpoint: string) => {
      const row = (
        await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint))
      )[0];
      return row && toInput(row);
    },

    save: async ({ endpoint, keys }: PushSubscriptionInput) => {
      await db
        .insert(pushSubscriptions)
        .values({ endpoint, ...keys, createdAt: new Date().toISOString() })
        .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: keys });
    },

    remove: async (endpoint: string) => {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
    },
  };
}
