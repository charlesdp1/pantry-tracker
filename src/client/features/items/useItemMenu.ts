import { useIonActionSheet } from '@ionic/react';
import type { Item } from '../../../shared/schemas/items';

export interface ItemActions {
  open?: () => void;
  use: () => void;
  edit: () => void;
  remove: () => void;
}

// The picked action runs once the sheet is gone, so a sheet or alert it presents does not open
// over a closing one.
export function useItemMenu() {
  const [presentSheet] = useIonActionSheet();
  return (item: Item, { open, use, edit, remove }: ItemActions) => {
    let picked: (() => void) | undefined;
    const pick = (action: () => void) => () => {
      picked = action;
    };
    void presentSheet({
      header: item.name,
      buttons: [
        ...(open ? [{ text: 'Ouvrir', handler: pick(open) }] : []),
        { text: 'Utiliser', handler: pick(use) },
        { text: 'Modifier', handler: pick(edit) },
        { text: 'Supprimer', role: 'destructive', handler: pick(remove) },
        { text: 'Annuler', role: 'cancel' },
      ],
      onDidDismiss: () => picked?.(),
    });
  };
}
