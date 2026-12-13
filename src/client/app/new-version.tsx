import { IonToast } from '@ionic/react';
import { useSyncExternalStore } from 'react';
import './new-version.css';

// After a deploy, a tab left open keeps running the old build. The Worker names its build on
// every API response, so the first request after a deploy offers to reload. Never forced: a
// reload would drop whatever form is open. A deploy also replaces the hashed chunks, so an old
// tab loading a page it never loaded offers the reload too.
let available = false;
const listeners = new Set<() => void>();

export function offerReload() {
  if (!available) {
    available = true;
    listeners.forEach((listener) => listener());
  }
}

export function checkVersion(response: Response) {
  const deployed = response.headers.get('X-App-Version');
  if (__APP_VERSION__ && deployed && deployed !== __APP_VERSION__) {
    offerReload();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function NewVersionToast() {
  const isAvailable = useSyncExternalStore(subscribe, () => available);
  return (
    <IonToast
      isOpen={isAvailable}
      className="new-version-toast"
      message="Une nouvelle version est disponible."
      position="top"
      swipeGesture="vertical"
      buttons={[{ text: 'Recharger', handler: () => location.reload() }]}
    />
  );
}
