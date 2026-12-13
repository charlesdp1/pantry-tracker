import { Hono } from 'hono';
import {
  itemInputSchema,
  maxPhotoBytes,
  openingSchema,
  photoContentTypes,
} from '../../shared/schemas/items';
import type { AppEnv } from '../bindings';
import { fail, mediaType, readJson, uuidParam } from '../http';
import { itemRepository } from '../infrastructure/item-repository';

export const itemRoutes = new Hono<AppEnv>();

itemRoutes.get('/items', async (c) => c.json({ items: await itemRepository(c.env.DB).list() }));

itemRoutes.post('/items', async (c) => {
  const input = await readJson(c, itemInputSchema);
  if (!input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  return c.json({ item: await itemRepository(c.env.DB).create(input.data) }, 201);
});

itemRoutes.put('/items/:id', async (c) => {
  const id = uuidParam(c, 'id');
  const input = await readJson(c, itemInputSchema);
  if (!id.success || !input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await itemRepository(c.env.DB).update(id.data, input.data);
  return item ? c.json({ item }) : fail(c, 'notFound', 404);
});

// Opening an Item holding several units opens only one of them (see Opening in GLOSSARY.md).
itemRoutes.post('/items/:id/open', async (c) => {
  const id = uuidParam(c, 'id');
  const opening = await readJson(c, openingSchema);
  if (!id.success || !opening.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const repository = itemRepository(c.env.DB);
  const existing = await repository.find(id.data);
  if (!existing) {
    return fail(c, 'notFound', 404);
  }
  if (existing.quantity === 1) {
    const item = await repository.update(id.data, opening.data);
    return item ? c.json({ item }) : fail(c, 'notFound', 404);
  }
  const photoId = existing.photoId ? await copyPhoto(c.env.PHOTOS, existing.photoId) : null;
  try {
    return c.json({ item: await repository.openOne(existing, opening.data, photoId) });
  } catch (error) {
    if (photoId) {
      // A failed cleanup must not hide why the split failed.
      await c.env.PHOTOS.delete(photoId).catch(() => undefined);
    }
    throw error;
  }
});

// Each Item owns its Photo, which goes away with it, so a split-off Item gets its own copy.
async function copyPhoto(photos: R2Bucket, photoId: string) {
  const original = await photos.get(photoId);
  if (!original) {
    return null;
  }
  const copyId = crypto.randomUUID();
  await photos.put(copyId, original.body, { httpMetadata: original.httpMetadata });
  return copyId;
}

itemRoutes.delete('/items/:id', async (c) => {
  const id = uuidParam(c, 'id');
  if (!id.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await itemRepository(c.env.DB).remove(id.data);
  if (!item) {
    return fail(c, 'notFound', 404);
  }
  if (item.photoId) {
    await c.env.PHOTOS.delete(item.photoId);
  }
  return c.body(null, 204);
});

// The browser already resized the Photo; the body streams to R2 untouched to stay within the
// Worker CPU budget (ADR 0001).
itemRoutes.put('/items/:id/photo', async (c) => {
  const id = uuidParam(c, 'id');
  const length = Number(c.req.header('Content-Length'));
  const body = c.req.raw.body;
  const contentType = mediaType(c);
  if (
    !id.success ||
    !body ||
    !photoContentTypes.includes(contentType) ||
    !Number.isInteger(length) ||
    length <= 0
  ) {
    return fail(c, 'invalidRequest', 400);
  }
  if (length > maxPhotoBytes) {
    return fail(c, 'tooLarge', 413);
  }
  const repository = itemRepository(c.env.DB);
  const existing = await repository.find(id.data);
  if (!existing) {
    return fail(c, 'notFound', 404);
  }
  const photoId = crypto.randomUUID();
  await c.env.PHOTOS.put(photoId, body, { httpMetadata: { contentType } });
  const item = await repository.update(id.data, { photoId });
  if (!item) {
    await c.env.PHOTOS.delete(photoId);
    return fail(c, 'notFound', 404);
  }
  if (existing.photoId) {
    await c.env.PHOTOS.delete(existing.photoId);
  }
  return c.json({ item });
});

itemRoutes.delete('/items/:id/photo', async (c) => {
  const id = uuidParam(c, 'id');
  if (!id.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const repository = itemRepository(c.env.DB);
  const existing = await repository.find(id.data);
  if (!existing) {
    return fail(c, 'notFound', 404);
  }
  const item = await repository.update(id.data, { photoId: null });
  if (existing.photoId) {
    await c.env.PHOTOS.delete(existing.photoId);
  }
  return item ? c.json({ item }) : fail(c, 'notFound', 404);
});

// A Photo id never gets new content: replacing a Photo creates a new id.
itemRoutes.get('/photos/:photoId', async (c) => {
  const photoId = uuidParam(c, 'photoId');
  if (!photoId.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const photo = await c.env.PHOTOS.get(photoId.data);
  if (!photo) {
    return fail(c, 'notFound', 404);
  }
  c.header('Content-Type', photo.httpMetadata?.contentType ?? 'application/octet-stream');
  c.header('Cache-Control', 'private, max-age=31536000, immutable');
  return c.body(photo.body);
});
