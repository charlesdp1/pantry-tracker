import { z } from 'zod';
import type { Opening } from '../expiration';

export const maxPhotoBytes = 2 * 1024 * 1024;
// Browsers that cannot encode WebP (Safari) send JPEG.
export const photoContentTypes = ['image/webp', 'image/jpeg'];

export const maxQuantity = 99;

export const kinds = [
  'meat',
  'seafood',
  'dairy',
  'fruits',
  'vegetables',
  'grains',
  'legumes',
  'bakery',
  'canned',
  'condiments',
  'snacks',
  'drinks',
  'leftovers',
] as const;
export const kindSchema = z.enum(kinds);
export type Kind = z.infer<typeof kindSchema>;

export const locations = ['fridge', 'freezer', 'cupboard'] as const;
export const locationSchema = z.enum(locations);
export type ItemLocation = z.infer<typeof locationSchema>;

export const itemInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  notes: z.string().trim().max(2000),
  kind: kindSchema.nullable(),
  location: locationSchema,
  // Optional for the same reason: omitted, it is today on create and the stored one on update.
  storedAt: z.iso.date().optional(),
  expirationDate: z.iso.date().nullable(),
  // Optional so an older app version, which omits it, cannot reopen or reseal an Item: omitted, it
  // is sealed on create and unchanged on update.
  openedAt: z.iso.date().nullable().optional(),
  // Optional so an older app version cannot reset it: omitted, it is 1 on create and unchanged on
  // update.
  quantity: z.int().min(1).max(maxQuantity).optional(),
});
export type ItemInput = z.infer<typeof itemInputSchema>;

const itemSchema = itemInputSchema.extend({
  storedAt: z.iso.date(),
  openedAt: z.iso.date().nullable(),
  quantity: z.int().min(1),
  id: z.uuid(),
  photoId: z.uuid().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Item = z.infer<typeof itemSchema>;

export const openingSchema = z.object({
  openedAt: z.iso.date(),
  expirationDate: z.iso.date(),
}) satisfies z.ZodType<Opening>;

export const itemResponseSchema = z.object({ item: itemSchema });
// `null` once the last unit was used and the Item removed.
export const usingResponseSchema = z.object({ item: itemSchema.nullable() });
export const itemListResponseSchema = z.object({ items: z.array(itemSchema) });
