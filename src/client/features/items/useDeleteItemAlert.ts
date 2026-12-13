import { useIonAlert } from '@ionic/react';
import type { Item } from '../../../shared/schemas/items';

// Presented through Ionic's controller, so the alert outlives the component that asked: deleting
// the Item can unmount that component while the alert is still closing.
export function useDeleteItemAlert() {
  const [presentAlert] = useIonAlert();
  return (
    item: Item,
    { onConfirm, onDismiss }: { onConfirm: () => void; onDismiss?: () => void },
  ) =>
    void presentAlert({
      header: `Supprimer « ${item.name} » ?`,
      message: 'L’article et sa photo seront supprimés définitivement.',
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        { text: 'Supprimer', role: 'destructive', handler: onConfirm },
      ],
      onDidDismiss: onDismiss,
    });
}
