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
import { daysBetween, expirationStatus, freshness } from '../../../shared/expiration';
import type { ExpirationStatus } from '../../../shared/expiration';
import type { Item } from '../../../shared/schemas/items';
import { useErrorToast } from '../../hooks/useErrorToast';
import { errorMessage } from '../../lib/http';
import { useDeleteItem, useOpenItem } from './api';
import { formatAge, formatDate } from './format';
import { FreshnessGauge } from './FreshnessGauge';
import { kindOf } from './kinds';
import { locationLabels } from './locations';
import { useDeleteItemAlert } from './useDeleteItemAlert';
import { useOpenItemSheet } from './useOpenItemSheet';
import './ItemRow.css';

export function ItemRow({
  item,
  today,
  showLocation,
  onEdit,
}: {
  item: Item;
  today: string;
  showLocation: boolean;
  onEdit: () => void;
}) {
  const rowRef = useRef<HTMLIonItemSlidingElement>(null);
  const openMutation = useOpenItem();
  const deleteMutation = useDeleteItem();
  const showError = useErrorToast();
  const chooseOpening = useOpenItemSheet();
  const confirmDelete = useDeleteItemAlert();

  const reportFailure = (task: Promise<unknown>) =>
    void task.catch((error: unknown) => showError(errorMessage(error)));

  // The row stays open behind the sheet or alert, so cancelling can slide it back.
  function closeRow() {
    void rowRef.current?.close();
  }

  function startOpening() {
    chooseOpening(item.expirationDate, today, {
      onPick: (opening) => reportFailure(openMutation.mutateAsync({ id: item.id, opening })),
      onDismiss: closeRow,
    });
  }

  function startDelete() {
    confirmDelete(item, {
      onConfirm: () => reportFailure(deleteMutation.mutateAsync(item.id)),
      onDismiss: closeRow,
    });
  }

  const itemFreshness = freshness(item.expirationDate, today);

  function closeOnEmptyTap(event: MouseEvent<HTMLIonItemOptionsElement>) {
    if (event.target === event.currentTarget) {
      closeRow();
    }
  }

  return (
    <IonItemSliding ref={rowRef}>
      {!item.openedAt && (
        <IonItemOptions side="start" onIonSwipe={startOpening} onClick={closeOnEmptyTap}>
          <IonItemOption color="primary" expandable onClick={startOpening}>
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
          {itemFreshness && <FreshnessGauge freshness={itemFreshness} size="compact" />}
          {showLocation && <p className="tag">{locationLabels[item.location]}</p>}
          {item.openedAt && <p className="tag">Ouvert</p>}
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
      <IonItemOptions side="end" onIonSwipe={startDelete} onClick={closeOnEmptyTap}>
        <IonItemOption color="danger" expandable onClick={startDelete}>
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
