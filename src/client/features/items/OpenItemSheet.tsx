import { IonActionSheet } from '@ionic/react';
import { openingChoices } from '../../../shared/expiration';
import type { Opening } from '../../../shared/expiration';
import { formatDate } from './format';

type Props = {
  expirationDate: string | null;
  today: string;
  onPick: (opening: Opening) => void;
  onDismiss: () => void;
};

// Unmount it from `onDismiss`, which runs after the closing animation.
export function OpenItemSheet({ expirationDate, today, onPick, onDismiss }: Props) {
  return (
    <IonActionSheet
      isOpen
      header="Se garde combien de temps une fois ouvert ?"
      buttons={[
        ...openingChoices(expirationDate, today).map(({ days, opening }) => ({
          text:
            days === null
              ? `Garder la date (${formatDate(opening.expirationDate)})`
              : `${duration(days)} · jusqu’au ${formatDate(opening.expirationDate)}`,
          handler: () => onPick(opening),
        })),
        { text: 'Annuler', role: 'cancel' },
      ]}
      onDidDismiss={onDismiss}
    />
  );
}

const duration = (days: number) => (days < 14 ? `${days} jours` : `${days / 7} semaines`);
