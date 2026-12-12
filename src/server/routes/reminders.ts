import { Hono } from 'hono';
import { endpointInputSchema, pushSubscriptionSchema } from '../../shared/schemas/reminders';
import { sendTestReminder, vapidPublicKey } from '../application/expiration-reminder';
import type { AppEnv } from '../bindings';
import { fail, readJson } from '../http';
import { pushSubscriptionRepository } from '../infrastructure/push-subscription-repository';

export const reminderRoutes = new Hono<AppEnv>();

reminderRoutes.get('/reminders/key', (c) =>
  c.json({ publicKey: vapidPublicKey(c.env.VAPID_PRIVATE_KEY) }),
);

reminderRoutes.put('/reminders/subscription', async (c) => {
  const input = await readJson(c, pushSubscriptionSchema);
  if (!input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  await pushSubscriptionRepository(c.env.DB).save(input.data);
  return c.body(null, 204);
});

reminderRoutes.delete('/reminders/subscription', async (c) => {
  const input = await readJson(c, endpointInputSchema);
  if (!input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  await pushSubscriptionRepository(c.env.DB).remove(input.data.endpoint);
  return c.body(null, 204);
});

// Sends only to the device that asks, so it needs no notion of who is asking.
reminderRoutes.post('/reminders/test', async (c) => {
  const input = await readJson(c, endpointInputSchema);
  if (!input.success) {
    return fail(c, 'invalidRequest', 400);
  }
  const subscription = await pushSubscriptionRepository(c.env.DB).find(input.data.endpoint);
  if (!subscription || !(await sendTestReminder(c.env, subscription, new Date()))) {
    return fail(c, 'notFound', 404);
  }
  return c.body(null, 204);
});
