import { Hono } from 'hono';
import {
  itemInputSchema,
  maxPhotoBytes,
  openingSchema,
  photoContentTypes,
} from '../../shared/schemas/items';
import { pantry } from '../application/pantry';
import type { AppEnv } from '../bindings';
import { fail, mediaType, readJson, uuidParam } from '../http';

export const itemRoutes = new Hono<AppEnv>();

itemRoutes.get('/items', async (c) => c.json({ items: await pantry(c.env).list() }));

itemRoutes.post('/items', async (c) => {
  const input = await readJson(c, itemInputSchema);
  if (!input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  return c.json({ item: await pantry(c.env).create(input.data) }, 201);
});

itemRoutes.put('/items/:id', async (c) => {
  const id = uuidParam(c, 'id');
  const input = await readJson(c, itemInputSchema);
  if (!id.success || !input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await pantry(c.env).update(id.data, input.data);
  return item ? c.json({ item }) : fail(c, 'notFound', 404);
});

itemRoutes.post('/items/:id/open', async (c) => {
  const id = uuidParam(c, 'id');
  const opening = await readJson(c, openingSchema);
  if (!id.success || !opening.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await pantry(c.env).open(id.data, opening.data);
  return item ? c.json({ item }) : fail(c, 'notFound', 404);
});

itemRoutes.post('/items/:id/use', async (c) => {
  const id = uuidParam(c, 'id');
  if (!id.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await pantry(c.env).use(id.data);
  return item === undefined ? fail(c, 'notFound', 404) : c.json({ item });
});

itemRoutes.delete('/items/:id', async (c) => {
  const id = uuidParam(c, 'id');
  if (!id.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await pantry(c.env).remove(id.data);
  return item ? c.body(null, 204) : fail(c, 'notFound', 404);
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
  const item = await pantry(c.env).setPhoto(id.data, body, contentType);
  return item ? c.json({ item }) : fail(c, 'notFound', 404);
});

itemRoutes.delete('/items/:id/photo', async (c) => {
  const id = uuidParam(c, 'id');
  if (!id.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const item = await pantry(c.env).removePhoto(id.data);
  return item ? c.json({ item }) : fail(c, 'notFound', 404);
});

itemRoutes.get('/photos/:photoId', async (c) => {
  const photoId = uuidParam(c, 'photoId');
  if (!photoId.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const photo = await pantry(c.env).readPhoto(photoId.data);
  if (!photo) {
    return fail(c, 'notFound', 404);
  }
  c.header('Content-Type', photo.httpMetadata?.contentType ?? 'application/octet-stream');
  // A Photo id never gets new content, so it can be cached for good.
  c.header('Cache-Control', 'private, max-age=31536000, immutable');
  return c.body(photo.body);
});
