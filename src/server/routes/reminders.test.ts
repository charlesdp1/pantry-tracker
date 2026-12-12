import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../index';
import { browserSubscription } from '../test-push';

const request = (path: string, init?: RequestInit) =>
  app.request(`http://localhost${path}`, init, env);
const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const pushService = (status: number) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status }));

describe('reminders', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends a test reminder only to the subscribed device that asks', async () => {
    const asking = await browserSubscription('https://push.example/asking');
    const other = await browserSubscription('https://push.example/other');
    for (const subscription of [asking, other]) {
      expect((await request('/api/reminders/subscription', json('PUT', subscription))).status).toBe(
        204,
      );
    }
    const fetch = pushService(201);

    const response = await request(
      '/api/reminders/test',
      json('POST', { endpoint: asking.endpoint }),
    );

    expect(response.status).toBe(204);
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([asking.endpoint]);
  });

  it('stops sending to a device once it unsubscribes', async () => {
    const subscription = await browserSubscription('https://push.example/leaving');
    await request('/api/reminders/subscription', json('PUT', subscription));
    await request(
      '/api/reminders/subscription',
      json('DELETE', { endpoint: subscription.endpoint }),
    );
    const fetch = pushService(201);

    const response = await request(
      '/api/reminders/test',
      json('POST', { endpoint: subscription.endpoint }),
    );

    expect(response.status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('answers 404 to a test on a device the push service says is gone, and forgets it', async () => {
    const subscription = await browserSubscription('https://push.example/expired');
    await request('/api/reminders/subscription', json('PUT', subscription));
    const fetch = pushService(410);
    const test = () =>
      request('/api/reminders/test', json('POST', { endpoint: subscription.endpoint }));

    expect((await test()).status).toBe(404);
    expect((await test()).status).toBe(404);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects a subscription whose endpoint is not https', async () => {
    const subscription = await browserSubscription('http://push.example/plain');
    expect((await request('/api/reminders/subscription', json('PUT', subscription))).status).toBe(
      400,
    );
  });
});
