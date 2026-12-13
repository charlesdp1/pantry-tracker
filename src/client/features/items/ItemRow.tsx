import {
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
} from '@ionic/react';
import { trash } from 'ionicons/icons';
import { useRef } from 'react';
import type { MouseEvent } from 'react';
import { daysBetween, expirationStatus } from '../../../shared/expiration';
import type { ExpirationStatus } from '../../../shared/expiration';
import type { Item } from '../../../shared/schemas/items';
import { formatAge, formatDate } from './format';
import { kindOf } from './kinds';

export function ItemRow({
  item,
  today,
  onEdit,
  onOpenItem,
  onDelete,
}: {
  item: Item;
  today: string;
  onEdit: () => void;
  onOpenItem: (row: HTMLIonItemSlidingElement) => void;
  onDelete: (row: HTMLIonItemSlidingElement) => void;
}) {
  const rowRef = useRef<HTMLIonItemSlidingElement>(null);

  function requestOpen() {
    if (rowRef.current) {
      onOpenItem(rowRef.current);
    }
  }

  function requestDelete() {
    if (rowRef.current) {
      onDelete(rowRef.current);
    }
  }

  function closeOnEmptyTap(event: MouseEvent<HTMLIonItemOptionsElement>) {
    if (event.target === event.currentTarget) {
      void rowRef.current?.close();
    }
  }

  return (
    <IonItemSliding ref={rowRef}>
      {!item.openedAt && (
        <IonItemOptions side="start" onIonSwipe={requestOpen} onClick={closeOnEmptyTap}>
          <IonItemOption color="primary" expandable onClick={requestOpen}>
            Ouvrir
          </IonItemOption>
        </IonItemOptions>
      )}
      <IonItem button onClick={onEdit}>
        <span slot="start" className="kind-emoji" aria-hidden="true">
          {kindOf(item.kind).emoji}
        </span>
        <IonLabel>
          <h2>
            {item.name}
            {item.quantity > 1 && <span className="quantity"> ×{item.quantity}</span>}
          </h2>
          {item.openedAt && <p className="opened">Ouvert</p>}
          <ExpirationHint
            date={item.expirationDate}
            status={expirationStatus(item.expirationDate, today)}
          />
          {item.notes && <p>{item.notes}</p>}
        </IonLabel>
        <span slot="end" className="stored-age">
          {formatAge(Math.max(0, daysBetween(item.storedAt, today)))}
        </span>
      </IonItem>
      {/* ionSwipe fires on a full swipe over the expandable option. While the row is open, Ionic
          lets taps on the Item fall through to the options' empty area: closing there matches iOS. */}
      <IonItemOptions side="end" onIonSwipe={requestDelete} onClick={closeOnEmptyTap}>
        <IonItemOption color="danger" expandable onClick={requestDelete}>
          {/* Ionic keeps an aria-label set on the option on its host, away from the inner button. */}
          <IonIcon slot="icon-only" icon={trash} aria-label="Supprimer" />
        </IonItemOption>
      </IonItemOptions>
    </IonItemSliding>
  );
}

// Only Expired and Expiring Soon Items show their Expiration Date on the list.
function ExpirationHint({ date, status }: { date: string | null; status: ExpirationStatus }) {
  if (!date || (status !== 'expired' && status !== 'expiringSoon')) {
    return null;
  }
  return (
    <p className={`expiration expiration-${status}`}>
      {status === 'expired' ? 'Expiré le' : 'Expire le'} {formatDate(date)}
    </p>
  );
}
