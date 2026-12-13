import { useIonActionSheet } from '@ionic/react';
import { openingChoices } from '../../../shared/expiration';
import type { Opening } from '../../../shared/expiration';
import { formatDate } from './format';

const duration = (days: number) => (days < 14 ? `${days} jours` : `${days / 7} semaines`);

// Presented through Ionic's controller, so the sheet outlives a row that a refetch unmounts.
export function useOpenItemSheet() {
  const [presentSheet] = useIonActionSheet();
  return (
    expirationDate: string | null,
    today: string,
    { onPick, onDismiss }: { onPick: (opening: Opening) => void; onDismiss?: () => void },
  ) =>
    void presentSheet({
      header: 'Se garde combien de temps une fois ouvert ?',
      buttons: [
        ...openingChoices(expirationDate, today).map(({ days, opening }) => ({
          text:
            days === null
              ? `Garder la date (${formatDate(opening.expirationDate)})`
              : `${duration(days)} · jusqu’au ${formatDate(opening.expirationDate)}`,
          handler: () => onPick(opening),
        })),
        { text: 'Annuler', role: 'cancel' },
      ],
      onDidDismiss: onDismiss,
    });
}
