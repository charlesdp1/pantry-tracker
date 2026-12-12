import { z } from 'zod';

export const maxPhotoBytes = 2 * 1024 * 1024;
// Browsers that cannot encode WebP (Safari) send JPEG.
export const photoContentTypes = ['image/webp', 'image/jpeg'];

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
});
export type ItemInput = z.infer<typeof itemInputSchema>;

const itemSchema = itemInputSchema.extend({
  storedAt: z.iso.date(),
  openedAt: z.iso.date().nullable(),
  id: z.uuid(),
  photoId: z.uuid().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Item = z.infer<typeof itemSchema>;

export const itemResponseSchema = z.object({ item: itemSchema });
export const itemListResponseSchema = z.object({ items: z.array(itemSchema) });
