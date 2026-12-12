import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { itemRepository } from '../infrastructure/item-repository';
import { pushSubscriptionRepository } from '../infrastructure/push-subscription-repository';
import { browserSubscription } from '../test-push';
import {
  householdToday,
  reminder,
  sendExpirationReminders,
  vapidPublicKey,
} from './expiration-reminder';

const item = (name: string, expirationDate: string | null) => ({ name, expirationDate });
const subscription = async (endpoint: string) =>
  pushSubscriptionRepository(env.DB).save(await browserSubscription(endpoint));

describe('householdToday', () => {
  it.each([
    [
      'late evening in Montréal is still the previous UTC day',
      '2026-12-13T03:00:00Z',
      '2026-12-12',
    ],
    ['the summer cron run', '2026-07-01T13:00:00Z', '2026-07-01'],
  ])('%s', (_, now, expected) => {
    expect(householdToday(new Date(now))).toBe(expected);
  });
});

describe('reminder', () => {
  it('lists Items expiring today and in 7 days, sorted, and nothing else', () => {
    const items = [
      item('yogourt', '2026-12-12'),
      item('Lait', '2026-12-12'),
      item('poulet', '2026-12-19'),
      item('pain', '2026-12-11'),
      item('riz', '2026-12-15'),
      item('sel', null),
    ];
    expect(reminder(items, '2026-12-12')).toEqual({
      title: '3 articles à surveiller',
      body: 'Expire aujourd’hui : Lait, yogourt\nDans 7 jours : poulet',
    });
  });

  it('leaves out an empty group and counts a single Item in the singular', () => {
    expect(reminder([item('poulet', '2026-12-19')], '2026-12-12')).toEqual({
      title: '1 article à surveiller',
      body: 'Dans 7 jours : poulet',
    });
  });

  it('is null when no Item matches', () => {
    expect(reminder([item('pain', '2026-12-11')], '2026-12-12')).toBeNull();
  });

  it('shows the first four names and counts the rest', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => item(name, '2026-12-12'));
    expect(reminder(items, '2026-12-12')).toEqual({
      title: '6 articles à surveiller',
      body: 'Expire aujourd’hui : a, b, c, d +2',
    });
  });
});

it('derives the public key the key generator printed for the same key pair', () => {
  const jwk = JSON.stringify({
    kty: 'EC',
    crv: 'P-256',
    x: 'H5p7kaaWes0HhOax-PeEJtF6LhMy3d8veJ0eOaKPHTY',
    y: '1luaYaM6wuKy6MskQ0wg7Gn3_M9NZWEfJJTx8fnHiOo',
    d: '6SosV5_IEAAJq5-obB9jQgZR3IvTBahkO0y4wVgKWa8',
  });
  expect(vapidPublicKey(jwk)).toBe(
    'BB-ae5GmlnrNB4Tmsfj3hCbRei4TMt3fL3idHjmijx021luaYaM6wuKy6MskQ0wg7Gn3_M9NZWEfJJTx8fnHiOo',
  );
});

describe('sendExpirationReminders', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends to every device, then forgets the ones the push service says are gone', async () => {
    await subscription('https://push.example/kept');
    await subscription('https://push.example/gone');
    await itemRepository(env.DB).create({
      name: 'Lait',
      notes: '',
      kind: null,
      location: 'fridge',
      expirationDate: '2027-01-05',
    });
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(
        async (url) => new Response(null, { status: String(url).endsWith('/gone') ? 410 : 201 }),
      );

    await sendExpirationReminders(env, new Date('2027-01-05T13:00:00Z'));

    expect(fetch.mock.calls.map(([url]) => String(url)).sort()).toEqual([
      'https://push.example/gone',
      'https://push.example/kept',
    ]);
    const endpoints = (await pushSubscriptionRepository(env.DB).list()).map((s) => s.endpoint);
    expect(endpoints).toEqual(['https://push.example/kept']);
  });

  it('sends nothing on a day with no Item to list', async () => {
    await subscription('https://push.example/quiet');
    const fetch = vi.spyOn(globalThis, 'fetch');

    await sendExpirationReminders(env, new Date('2030-06-01T13:00:00Z'));

    expect(fetch).not.toHaveBeenCalled();
  });
});
