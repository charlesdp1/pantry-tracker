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
  // Optional so an app version from before Locations can still save; omitting it keeps the stored one.
  location: locationSchema.nullable().optional(),
  // Optional for the same reason: omitted, it is today on create and the stored one on update.
  storedAt: z.iso.date().optional(),
  expirationDate: z.iso.date().nullable(),
});
export type ItemInput = z.infer<typeof itemInputSchema>;

const itemSchema = itemInputSchema.extend({
  location: locationSchema.nullable(),
  storedAt: z.iso.date(),
  id: z.uuid(),
  photoId: z.uuid().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Item = z.infer<typeof itemSchema>;

export const itemResponseSchema = z.object({ item: itemSchema });
export const itemListResponseSchema = z.object({ items: z.array(itemSchema) });
