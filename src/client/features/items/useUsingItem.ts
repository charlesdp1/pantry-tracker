import { useIonToast } from '@ionic/react';
import { useRef, useState } from 'react';
import type { Item } from '../../../shared/schemas/items';
import { useErrorToast } from '../../hooks/useErrorToast';
import { errorMessage } from '../../lib/http';
import { useUseItem } from './api';

// Using the last unit removes the Item for good, so its row hides at once and the server is asked
// only once the undo toast is gone. Closing the app meanwhile keeps the Item.
export function useUsingItem() {
  const [usingUp, setUsingUp] = useState<ReadonlySet<string>>(new Set());
  const [presentToast, dismissToast] = useIonToast();
  const lastToast = useRef(Promise.resolve());
  const showError = useErrorToast();
  const using = useUseItem();

  const take = (id: string) =>
    using.mutateAsync(id).catch((error: unknown) => showError(errorMessage(error)));

  const reveal = (id: string) =>
    setUsingUp((ids) => new Set([...ids].filter((usingId) => usingId !== id)));

  function startUsing(item: Item) {
    if (item.quantity > 1) {
      void take(item.id);
      return;
    }
    setUsingUp((ids) => new Set([...ids, item.id]));
    // `presentToast` does nothing while its previous toast is up, so that one is dismissed first,
    // which settles its Item. The chain keeps quick Usings in order.
    lastToast.current = lastToast.current.then(dismissToast).then(() =>
      presentToast({
        message: `« ${item.name} » terminé`,
        duration: 4000,
        position: 'bottom',
        buttons: [{ text: 'Annuler', role: 'cancel' }],
        onDidDismiss: ({ detail }) => {
          if (detail.role === 'cancel') {
            reveal(item.id);
          } else {
            void take(item.id).finally(() => reveal(item.id));
          }
        },
      }),
    );
  }

  return { usingUp, startUsing };
}
