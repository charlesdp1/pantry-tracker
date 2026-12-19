import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import {
  itemListResponseSchema,
  itemResponseSchema,
  maxPhotoBytes,
  usingResponseSchema,
} from '../../shared/schemas/items';
import type { ItemInput } from '../../shared/schemas/items';
import { app } from '../index';

const origin = 'http://localhost';
const request = (path: string, init?: RequestInit, bindings = env) =>
  app.request(`${origin}${path}`, init, bindings);
const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const photo = (bytes: Uint8Array<ArrayBuffer>): RequestInit => ({
  method: 'PUT',
  headers: { 'Content-Type': 'image/webp', 'Content-Length': String(bytes.byteLength) },
  body: bytes,
});
const tomatoes: ItemInput = {
  name: 'Tomates en conserve',
  notes: '',
  kind: 'canned',
  location: 'cupboard',
  storedAt: '2026-06-01',
  expirationDate: '2027-03-01',
};

const list = async () =>
  itemListResponseSchema.parse(await (await request('/api/items')).json()).items;

async function create(input = tomatoes) {
  const response = await request('/api/items', json('POST', input));
  expect(response.status).toBe(201);
  return itemResponseSchema.parse(await response.json()).item;
}

async function use(id: string) {
  const response = await request(`/api/items/${id}/use`, json('POST', {}));
  expect(response.status).toBe(200);
  return usingResponseSchema.parse(await response.json()).item;
}

describe('items', () => {
  it('creates, lists, updates and deletes an Item', async () => {
    const item = await create({ ...tomatoes, openedAt: '2026-07-01' });
    expect(item).toMatchObject({ kind: 'canned', location: 'cupboard', openedAt: '2026-07-01' });

    const updated = await request(
      `/api/items/${item.id}`,
      json('PUT', {
        ...tomatoes,
        notes: 'Étagère du haut',
        kind: null,
        location: 'freezer',
        expirationDate: null,
        openedAt: null,
      }),
    );
    expect(itemResponseSchema.parse(await updated.json()).item).toMatchObject({
      notes: 'Étagère du haut',
      kind: null,
      location: 'freezer',
      expirationDate: null,
      openedAt: null,
    });

    const list = itemListResponseSchema.parse(await (await request('/api/items')).json());
    expect(list.items.map(({ id }) => id)).toEqual([item.id]);

    expect((await request(`/api/items/${item.id}`, { method: 'DELETE' })).status).toBe(204);
    expect((await request(`/api/items/${item.id}`, { method: 'DELETE' })).status).toBe(404);
  });

  it('rejects a blank name and an invalid date', async () => {
    for (const input of [
      { ...tomatoes, name: '   ' },
      { ...tomatoes, expirationDate: '2027-02-30' },
      { ...tomatoes, kind: 'frozen' },
      { ...tomatoes, location: 'counter' },
      { ...tomatoes, location: null },
      { ...tomatoes, storedAt: '2026-13-01' },
    ]) {
      expect((await request('/api/items', json('POST', input))).status).toBe(400);
    }
  });

  it('defaults Quantity to 1, keeps it when omitted and rejects non-whole or out-of-range ones', async () => {
    const item = await create();
    expect(item.quantity).toBe(1);

    await request(`/api/items/${item.id}`, json('PUT', { ...tomatoes, quantity: 3 }));
    const updated = await request(`/api/items/${item.id}`, json('PUT', tomatoes));
    expect(itemResponseSchema.parse(await updated.json()).item.quantity).toBe(3);

    for (const quantity of [0, 1.5, 100]) {
      expect((await request('/api/items', json('POST', { ...tomatoes, quantity }))).status).toBe(
        400,
      );
    }
  });

  it('rejects cross-site writes', async () => {
    const response = await request('/api/items', {
      ...json('POST', tomatoes),
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    });
    expect(response.status).toBe(403);
  });
});

describe('photos', () => {
  it('keeps the Stored and Opened Dates when an older app version saves without them', async () => {
    const item = await create({ ...tomatoes, openedAt: '2026-07-01' });
    const { storedAt: _, ...older } = tomatoes;

    const updated = await request(`/api/items/${item.id}`, json('PUT', older));
    expect(itemResponseSchema.parse(await updated.json()).item).toMatchObject({
      storedAt: '2026-06-01',
      openedAt: '2026-07-01',
    });

    const created = itemResponseSchema.parse(
      await (await request('/api/items', json('POST', older))).json(),
    ).item;
    expect(created.storedAt).toBe(created.createdAt.slice(0, 10));
    expect(created.openedAt).toBeNull();
  });

  it('replaces a Photo and removes it with its Item', async () => {
    const item = await create();

    const first = itemResponseSchema.parse(
      await (await request(`/api/items/${item.id}/photo`, photo(new Uint8Array([1, 2, 3])))).json(),
    ).item;
    const second = itemResponseSchema.parse(
      await (await request(`/api/items/${item.id}/photo`, photo(new Uint8Array([4, 5])))).json(),
    ).item;

    expect(second.photoId).not.toBe(first.photoId);
    expect(await env.PHOTOS.get(first.photoId ?? '')).toBeNull();
    const served = await request(`/api/photos/${second.photoId}`);
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(new Uint8Array([4, 5]));

    await request(`/api/items/${item.id}`, { method: 'DELETE' });
    expect(await env.PHOTOS.get(second.photoId ?? '')).toBeNull();
  });

  it('accepts a Photo content type with parameters or another case', async () => {
    const item = await create();
    const response = await request(`/api/items/${item.id}/photo`, {
      ...photo(new Uint8Array([1])),
      headers: { 'Content-Type': 'image/JPEG; q=1', 'Content-Length': '1' },
    });
    expect(response.status).toBe(200);
    const served = await request(
      `/api/photos/${itemResponseSchema.parse(await response.json()).item.photoId}`,
    );
    expect(served.headers.get('Content-Type')).toBe('image/jpeg');
  });

  it('refuses a Photo over the size limit', async () => {
    const item = await create();
    const response = await request(
      `/api/items/${item.id}/photo`,
      photo(new Uint8Array(maxPhotoBytes + 1)),
    );
    expect(response.status).toBe(413);
  });
});

describe('access', () => {
  const production = { ...env, ACCESS_DISABLED: undefined };

  it('refuses requests without an Access token', async () => {
    const bindings = {
      ...production,
      ACCESS_TEAM_DOMAIN: 'https://team.cloudflareaccess.com',
      ACCESS_AUD: 'aud',
    };
    expect((await request('/api/items', undefined, bindings)).status).toBe(401);
  });

  it('fails closed when the Access settings are missing', async () => {
    expect((await request('/api/items', undefined, production)).status).toBe(500);
  });
});

describe('opening', () => {
  const opening = { openedAt: '2026-07-01', expirationDate: '2026-07-08' };
  const open = (id: string) => request(`/api/items/${id}/open`, json('POST', opening));

  it('opens an Item holding one unit in place', async () => {
    const item = await create();
    const before = (await list()).length;

    const response = await open(item.id);

    expect(itemResponseSchema.parse(await response.json()).item).toMatchObject({
      id: item.id,
      quantity: 1,
      ...opening,
    });
    expect(await list()).toHaveLength(before);
  });

  it('splits one opened unit, with its own Photo, off an Item holding several', async () => {
    const item = await create({ ...tomatoes, quantity: 3 });
    await request(`/api/items/${item.id}/photo`, photo(new Uint8Array([1, 2, 3])));

    const opened = itemResponseSchema.parse(await (await open(item.id)).json()).item;

    expect(opened).toMatchObject({
      name: tomatoes.name,
      kind: 'canned',
      location: 'cupboard',
      storedAt: '2026-06-01',
      quantity: 1,
      ...opening,
    });
    const sealed = (await list()).find(({ id }) => id === item.id);
    expect(sealed).toMatchObject({ quantity: 2, openedAt: null, expirationDate: '2027-03-01' });
    expect(opened.photoId).not.toBe(sealed?.photoId);

    await request(`/api/items/${item.id}`, { method: 'DELETE' });
    const served = await request(`/api/photos/${opened.photoId}`);
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('never opens more units than an Item holds when two Openings race', async () => {
    const item = await create({ ...tomatoes, name: 'Pois chiches', quantity: 2 });

    const responses = await Promise.all([open(item.id), open(item.id)]);

    expect(responses.map(({ status }) => status)).toEqual([200, 200]);
    const units = (await list()).filter(({ name }) => name === 'Pois chiches');
    expect(units.reduce((sum, { quantity }) => sum + quantity, 0)).toBe(2);
    expect(units.every(({ openedAt }) => openedAt === opening.openedAt)).toBe(true);
  });

  it('rejects an Opening without dates', async () => {
    const item = await create();
    const response = await request(`/api/items/${item.id}/open`, json('POST', {}));
    expect(response.status).toBe(400);
  });
});

describe('using', () => {
  it('takes one unit, then removes the Item and its Photo with the last one', async () => {
    const item = await create({ ...tomatoes, quantity: 2 });
    await request(`/api/items/${item.id}/photo`, photo(new Uint8Array([1, 2, 3])));

    expect(await use(item.id)).toMatchObject({ id: item.id, quantity: 1 });
    const { photoId } = (await list()).find(({ id }) => id === item.id) ?? {};

    expect(await use(item.id)).toBeNull();
    expect((await list()).some(({ id }) => id === item.id)).toBe(false);
    expect((await request(`/api/photos/${photoId}`)).status).toBe(404);
    expect((await request(`/api/items/${item.id}/use`, json('POST', {}))).status).toBe(404);
  });

  it('takes one unit per Using when two race', async () => {
    const item = await create({ ...tomatoes, name: 'Barres tendres', quantity: 3 });

    await Promise.all([use(item.id), use(item.id)]);

    expect((await list()).find(({ id }) => id === item.id)).toMatchObject({ quantity: 1 });
  });

  it('rejects an invalid id', async () => {
    expect((await request('/api/items/nope/use', json('POST', {}))).status).toBe(400);
  });
});
