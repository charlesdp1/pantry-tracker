import { buildPushHTTPRequest } from '@pushforge/builder';
import { z } from 'zod';
import { addDays, expiringSoonDays } from '../../shared/expiration';
import type { PushSubscriptionInput } from '../../shared/schemas/reminders';
import type { Bindings } from '../bindings';
import { itemRepository } from '../infrastructure/item-repository';
import { pushSubscriptionRepository } from '../infrastructure/push-subscription-repository';

// The cron has no viewer whose local day to use, so the household's time zone stands in.
const householdTimeZone = 'America/Toronto';
const maxNamesPerLine = 4;
const emptyTestBody = 'Aucun aliment à signaler aujourd’hui.';

export function householdToday(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: householdTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

type Dated = { name: string; expirationDate: string | null };

function line(label: string, names: Array<string>) {
  if (names.length === 0) {
    return [];
  }
  const shown = names.slice(0, maxNamesPerLine).join(', ');
  const hidden = names.length - maxNamesPerLine;
  return [`${label} : ${shown}${hidden > 0 ? ` +${hidden}` : ''}`];
}

// Null when no Item enters Expiring Soon or reaches its Expiration Date today: nothing to send.
export function reminderBody(items: Array<Dated>, today: string) {
  const namesOn = (date: string) =>
    items
      .flatMap((item) => (item.expirationDate === date ? [item.name] : []))
      .sort((a, b) => a.localeCompare(b, 'fr-CA'));
  const lines = [
    ...line('Expire aujourd’hui', namesOn(today)),
    ...line(`Dans ${expiringSoonDays} jours`, namesOn(addDays(today, expiringSoonDays))),
  ];
  return lines.length > 0 ? lines.join('\n') : null;
}

async function todaysBody(env: Bindings, now: Date) {
  const today = householdToday(now);
  const items = await itemRepository(env.DB).withExpirationDates([
    today,
    addDays(today, expiringSoonDays),
  ]);
  return reminderBody(items, today);
}

// False when the push service says the subscription is gone; it is then forgotten.
async function send(env: Bindings, subscription: PushSubscriptionInput, body: string) {
  const request = await buildPushHTTPRequest({
    privateJWK: env.VAPID_PRIVATE_KEY,
    subscription,
    message: {
      payload: { title: 'Bouffe', body },
      adminContact: 'https://pantry.charlescode.ca',
      // A newer reminder replaces one still undelivered; yesterday's is no longer worth showing.
      options: { topic: 'expiration-reminder', ttl: 12 * 60 * 60 },
    },
  });
  const response = await fetch(request.endpoint, {
    method: 'POST',
    headers: request.headers,
    body: request.body,
  });
  if (response.status === 404 || response.status === 410) {
    await pushSubscriptionRepository(env.DB).remove(subscription.endpoint);
    return false;
  }
  // Thrown so it shows: as a failed cron run in the Worker's logs, or as an error on the test link.
  if (!response.ok) {
    throw new Error(`Push failed: ${response.status} from ${new URL(subscription.endpoint).host}`);
  }
  return true;
}

export async function sendExpirationReminders(env: Bindings, now: Date) {
  const body = await todaysBody(env, now);
  if (!body) {
    return;
  }
  const subscriptions = await pushSubscriptionRepository(env.DB).list();
  await Promise.all(subscriptions.map((subscription) => send(env, subscription, body)));
}

export async function sendTestReminder(
  env: Bindings,
  subscription: PushSubscriptionInput,
  now: Date,
) {
  return send(env, subscription, (await todaysBody(env, now)) ?? emptyTestBody);
}

const publicJwkSchema = z.object({ x: z.string(), y: z.string() });

const fromBase64Url = (value: string) =>
  Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

// The uncompressed P-256 point browsers expect as `applicationServerKey`, base64url-encoded.
export function vapidPublicKey(privateJwk: string) {
  const { x, y } = publicJwkSchema.parse(JSON.parse(privateJwk));
  const point = new Uint8Array([4, ...fromBase64Url(x), ...fromBase64Url(y)]);
  return btoa(String.fromCharCode(...point))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}
