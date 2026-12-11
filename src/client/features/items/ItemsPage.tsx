import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useQuery } from '@tanstack/react-query';
import { add } from 'ionicons/icons';
import { useState } from 'react';
import { compareItems, expirationStatus } from '../../../shared/expiration';
import type { ExpirationStatus } from '../../../shared/expiration';
import type { Item } from '../../../shared/schemas/items';
import { useToday } from '../../hooks/useToday';
import { errorMessage } from '../../lib/http';
import { itemsQuery } from './api';
import { formatDate } from './format';
import { ItemModal } from './ItemModal';

// `null` is a new Item; `undefined` means the modal is closed.
type Editing = Item | null | undefined;

export function ItemsPage() {
  const items = useQuery(itemsQuery);
  const [editing, setEditing] = useState<Editing>(undefined);
  const [page, setPage] = useState<HTMLElement | null>(null);
  const today = useToday();

  return (
    <IonPage ref={setPage}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Garde-manger</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Garde-manger</IonTitle>
          </IonToolbar>
        </IonHeader>

        <div className="page-body">
          {items.isPending && (
            <div className="ion-padding ion-text-center">
              <IonSpinner aria-label="Chargement" />
            </div>
          )}
          {items.isError && (
            <div className="ion-padding">
              <p>{errorMessage(items.error)}</p>
              <IonButton fill="outline" onClick={() => void items.refetch()}>
                Réessayer
              </IonButton>
            </div>
          )}
          {items.isSuccess && items.data.length === 0 && (
            <p className="ion-padding muted">
              Le garde-manger est vide. Ajoutez un premier article avec le bouton ci-dessous.
            </p>
          )}
          {items.isSuccess && items.data.length > 0 && (
            <IonList inset>
              {items.data.toSorted(compareItems).map((item) => (
                <IonItem key={item.id} button onClick={() => setEditing(item)}>
                  <IonLabel>
                    <h2>{item.name}</h2>
                    {item.notes && <p>{item.notes}</p>}
                  </IonLabel>
                  <ExpirationLabel
                    date={item.expirationDate}
                    status={expirationStatus(item.expirationDate, today)}
                  />
                </IonItem>
              ))}
            </IonList>
          )}
        </div>

        <IonFab slot="fixed" vertical="bottom" horizontal="end" className="add-fab">
          <IonFabButton aria-label="Ajouter un article" onClick={() => setEditing(null)}>
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>
      </IonContent>

      <ItemModal item={editing} presentingElement={page} onClose={() => setEditing(undefined)} />
    </IonPage>
  );
}

function ExpirationLabel({ date, status }: { date: string | null; status: ExpirationStatus }) {
  return (
    <span slot="end" className={`expiration expiration-${status}`}>
      {status === 'expired' && <strong>Expiré</strong>}
      {status === 'expiringSoon' && <strong>Bientôt</strong>}
      {date ? formatDate(date) : 'Sans date'}
    </span>
  );
}
