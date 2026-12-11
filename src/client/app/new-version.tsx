import { toast } from 'sonner';

// After a deploy, a tab left open keeps running the old build. The Worker names its build on
// every API response, so the first request after a deploy offers to reload. Never forced: a
// reload would drop whatever form is open. A deploy also replaces the hashed chunks, so an old
// tab loading a page it never loaded offers the reload too.
export function offerReload() {
  toast('Une nouvelle version est disponible.', {
    id: 'new-version',
    duration: Infinity,
    action: { label: 'Recharger', onClick: () => location.reload() },
  });
}

export function checkVersion(response: Response) {
  const deployed = response.headers.get('X-App-Version');
  if (__APP_VERSION__ && deployed && deployed !== __APP_VERSION__) {
    offerReload();
  }
}
