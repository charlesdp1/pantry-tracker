// Push only: the app has no offline mode, so this worker never intercepts fetches.
self.addEventListener('push', (event) => {
  const { title = 'Bouffe', body = '' } = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      // A new Expiration Reminder replaces yesterday's instead of stacking under it.
      tag: 'expiration-reminder',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => (windows[0] ? windows[0].focus() : self.clients.openWindow('/'))),
  );
});
