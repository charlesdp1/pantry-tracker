const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

// What a browser's `PushSubscription.toJSON()` holds: encrypting to it needs a real P-256 point.
export async function browserSubscription(endpoint: string) {
  const keys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ]);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey));
  return {
    endpoint,
    keys: { p256dh: base64Url(raw), auth: base64Url(crypto.getRandomValues(new Uint8Array(16))) },
  };
}
