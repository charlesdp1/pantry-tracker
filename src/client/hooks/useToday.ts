import { useSyncExternalStore } from 'react';
import { localDate } from '../../shared/expiration';

function onReturn(update: () => void) {
  window.addEventListener('focus', update);
  document.addEventListener('visibilitychange', update);
  return () => {
    window.removeEventListener('focus', update);
    document.removeEventListener('visibilitychange', update);
  };
}

const today = () => localDate(new Date());

// The installed app stays open for days: re-read the date whenever it comes back to the screen.
export const useToday = () => useSyncExternalStore(onReturn, today);
