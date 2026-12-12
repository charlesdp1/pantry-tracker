import {
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useQuery } from '@tanstack/react-query';
import { add, settingsOutline } from 'ionicons/icons';
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { compareItems, daysBetween, expirationStatus } from '../../../shared/expiration';
import type { ExpirationStatus } from '../../../shared/expiration';
import { kinds, locations } from '../../../shared/schemas/items';
import type { Item, Kind } from '../../../shared/schemas/items';
import { useToday } from '../../hooks/useToday';
import { errorMessage } from '../../lib/http';
import { SettingsModal } from '../reminders/SettingsModal';
import { itemsQuery } from './api';
import { formatAge, formatDate } from './format';
import { ItemModal } from './ItemModal';
import { kindDisplay, kindOf, otherKind } from './kinds';
import { locationLabels } from './locations';

// `null` is a new Item; `undefined` means the modal is closed.
type Editing = Item | null | undefined;
// `null` shows every Item; 'other' shows Items without a Kind.
type KindFilter = Kind | 'other' | null;

const groupOf = (item: Item) => item.kind ?? 'other';

export function ItemsPage() {
  const items = useQuery(itemsQuery);
  const [editing, setEditing] = useState<Editing>(undefined);
  const [filter, setFilter] = useState<KindFilter>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const today = useToday();
  const all = items.data ?? [];
  const groups = [...kinds, 'other' as const].filter((group) =>
    all.some((item) => groupOf(item) === group),
  );
  // The chosen Kind's last Item may have been deleted or changed.
  const active = filter && groups.includes(filter) ? filter : null;
  const shown = (active ? all.filter((item) => groupOf(item) === active) : all).toSorted(
    compareItems(today),
  );
  const sections = locations.flatMap((itemLocation) => {
    const sectionItems = shown.filter((item) => item.location === itemLocation);
    return sectionItems.length > 0 ? [{ itemLocation, items: sectionItems }] : [];
  });

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Bouffe</IonTitle>
          <IonButtons slot="end">
            <IonButton aria-label="Réglages" onClick={() => setSettingsOpen(true)}>
              <IonIcon slot="icon-only" icon={settingsOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <IonRefresher
          slot="fixed"
          onIonRefresh={(event) => {
            void items.refetch().finally(() => event.detail.complete());
          }}
        >
          <IonRefresherContent />
        </IonRefresher>

        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Bouffe</IonTitle>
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
              Rien en réserve pour l’instant. Ajoutez un premier article avec le bouton ci-dessous.
            </p>
          )}
          {groups.length > 1 && (
            <div className="kind-filter" role="group" aria-label="Filtrer par catégorie">
              <FilterChip active={!active} onClick={() => setFilter(null)}>
                Tout
              </FilterChip>
              {groups.map((group) => {
                const display = group === 'other' ? otherKind : kindDisplay[group];
                return (
                  <FilterChip
                    key={group}
                    active={active === group}
                    onClick={() => setFilter(active === group ? null : group)}
                  >
                    {display.emoji} {display.label}
                  </FilterChip>
                );
              })}
            </div>
          )}
          {items.isSuccess &&
            sections.map(({ itemLocation, items: sectionItems }) => (
              <Fragment key={itemLocation}>
                {sections.length > 1 && (
                  <h2 className="location-header">{locationLabels[itemLocation]}</h2>
                )}
                <IonList inset>
                  {sectionItems.map((item) => (
                    <IonItem key={item.id} button onClick={() => setEditing(item)}>
                      <span slot="start" className="kind-emoji" aria-hidden="true">
                        {kindOf(item.kind).emoji}
                      </span>
                      <IonLabel>
                        <h2>{item.name}</h2>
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
                  ))}
                </IonList>
              </Fragment>
            ))}
        </div>

        <IonFab slot="fixed" vertical="bottom" horizontal="end" className="add-fab">
          <IonFabButton aria-label="Ajouter un article" onClick={() => setEditing(null)}>
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>
      </IonContent>

      <ItemModal item={editing} onClose={() => setEditing(undefined)} />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </IonPage>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <IonButton
      shape="round"
      fill={active ? 'solid' : 'outline'}
      color={active ? 'primary' : 'medium'}
      aria-pressed={active ? 'true' : 'false'}
      onClick={onClick}
    >
      {children}
    </IonButton>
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
