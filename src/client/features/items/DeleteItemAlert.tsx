import { IonAlert } from '@ionic/react';
import type { Item } from '../../../shared/schemas/items';

type Props = {
  item: Item;
  onConfirm: () => void;
  onDismiss: () => void;
};

// Mount it to ask; unmount it from `onDismiss`, which runs after the closing animation.
export function DeleteItemAlert({ item, onConfirm, onDismiss }: Props) {
  return (
    <IonAlert
      isOpen
      header={`Supprimer « ${item.name} » ?`}
      message="L’article et sa photo seront supprimés définitivement."
      buttons={[
        { text: 'Annuler', role: 'cancel' },
        { text: 'Supprimer', role: 'destructive', handler: onConfirm },
      ]}
      onDidDismiss={onDismiss}
    />
  );
}
