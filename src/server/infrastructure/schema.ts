import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { kinds, locations } from '../../shared/schemas/items';

export const items = sqliteTable('items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  notes: text('notes').notNull().default(''),
  kind: text('kind', { enum: kinds }),
  location: text('location', { enum: locations }).notNull(),
  storedAt: text('stored_at').notNull(),
  expirationDate: text('expiration_date'),
  photoId: text('photo_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
