import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { reminderKeyResponseSchema } from '../../../shared/schemas/reminders';
import { request, send, sendJson } from '../../lib/http';

// iOS exposes Web Push only to the app added to the Home Screen.
export const pushSupported =
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export class PermissionDeniedError extends Error {
  constructor() {
    super('Notification permission denied');
  }
}

// The browser has no push service to give: Brave by default, Chromium builds without Google's
// keys, private windows.
export class PushUnavailableError extends Error {
  constructor(public readonly cause: unknown) {
    super('Push subscription failed');
  }
}

const saveSubscription = (subscription: PushSubscription) =>
  send('/api/reminders/subscription', sendJson('PUT', subscription.toJSON()));

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

// Whether this device gets Expiration Reminders. Saving again on every read heals a server that
// forgot the device, for instance after the push service briefly reported it gone.
export const reminderSubscriptionQuery = queryOptions({
  queryKey: ['reminderSubscription'],
  queryFn: async () => {
    const subscription = await currentSubscription();
    if (subscription) {
      await saveSubscription(subscription);
    }
    return subscription?.endpoint ?? null;
  },
  enabled: pushSupported,
});

async function turnOn() {
  // First, so iOS still sees the tap that allows the permission prompt.
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new PermissionDeniedError();
  }
  const [registration, { publicKey }] = await Promise.all([
    navigator.serviceWorker.ready,
    request('/api/reminders/key', reminderKeyResponseSchema),
  ]);
  const subscription = await registration.pushManager
    .subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
    .catch((error: unknown) => {
      throw new PushUnavailableError(error);
    });
  await saveSubscription(subscription);
  return subscription.endpoint;
}

async function turnOff() {
  const subscription = await currentSubscription();
  if (subscription) {
    await send(
      '/api/reminders/subscription',
      sendJson('DELETE', { endpoint: subscription.endpoint }),
    );
    await subscription.unsubscribe();
  }
  return null;
}

export function useToggleReminders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) => (on ? turnOn() : turnOff()),
    onSuccess: (endpoint) => queryClient.setQueryData(reminderSubscriptionQuery.queryKey, endpoint),
    // A failure can leave the device half switched; read back what it really is.
    onError: () => queryClient.invalidateQueries(reminderSubscriptionQuery),
  });
}

export function useTestReminder() {
  return useMutation({
    mutationFn: (endpoint: string) => send('/api/reminders/test', sendJson('POST', { endpoint })),
  });
}
