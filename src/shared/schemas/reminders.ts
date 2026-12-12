import { z } from 'zod';

const endpointSchema = z.url({ protocol: /^https$/ }).max(2000);

// The shape of `PushSubscription.toJSON()`, minus the fields the server does not keep.
export const pushSubscriptionSchema = z.object({
  endpoint: endpointSchema,
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(200) }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export const endpointInputSchema = z.object({ endpoint: endpointSchema });

export const reminderKeyResponseSchema = z.object({ publicKey: z.string() });
