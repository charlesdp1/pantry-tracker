import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { kinds, locations } from '../../shared/schemas/items';

export const items = sqliteTable('items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  notes: text('notes').notNull().default(''),
  kind: text('kind', { enum: kinds }),
  location: text('location', { enum: locations }).notNull(),
  storedAt: text('stored_at').notNull(),
  expirationDate: text('expiration_date'),
  openedAt: text('opened_at'),
  quantity: integer('quantity').notNull().default(1),
  photoId: text('photo_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// One row per device that turned Expiration Reminders on; a device, not a person.
export const pushSubscriptions = sqliteTable('push_subscriptions', {
  endpoint: text('endpoint').primaryKey(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  createdAt: text('created_at').notNull(),
});
