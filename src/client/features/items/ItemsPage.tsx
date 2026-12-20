import {
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useQuery } from '@tanstack/react-query';
import { add, settingsOutline } from 'ionicons/icons';
import { Fragment, useState } from 'react';
import type { ReactNode } from 'react';
import { compareItems, isUrgent } from '../../../shared/expiration';
import { kinds, locations } from '../../../shared/schemas/items';
import type { Item, ItemLocation, Kind } from '../../../shared/schemas/items';
import { useToday } from '../../hooks/useToday';
import { errorMessage } from '../../lib/http';
import { SettingsModal } from '../reminders/SettingsModal';
import { itemsQuery } from './api';
import { ItemModal } from './ItemModal';
import { ItemRow } from './ItemRow';
import { kindDisplay, otherKind } from './kinds';
import { locationLabels } from './locations';
import { matchesSearch } from './search';
import { useUsingItem } from './useUsingItem';
import './ItemsPage.css';

// `null` is a new Item; `undefined` means the modal is closed.
type Editing = Item | null | undefined;
// `null` shows every Item; 'other' shows Items without a Kind.
type KindFilter = Kind | 'other' | null;

const groupOf = (item: Item) => item.kind ?? 'other';

// Expired and Expiring Soon Items leave their Location for a section at the top, so each Item
// shows once.
type Section = 'eatSoon' | ItemLocation;

const sectionTitles: Record<Section, string> = { eatSoon: 'À manger bientôt', ...locationLabels };

export function ItemsPage() {
  const items = useQuery(itemsQuery);
  const [editing, setEditing] = useState<Editing>(undefined);
  const [filter, setFilter] = useState<KindFilter>(null);
  const [search, setSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const today = useToday();
  const { usingUp, startUsing } = useUsingItem();
  const all = (items.data ?? []).filter((item) => !usingUp.has(item.id));
  // The chosen Kind's last Item may have been deleted or changed.
  const active = filter && all.some((item) => groupOf(item) === filter) ? filter : null;
  const found = all.filter((item) => matchesSearch(item, search));
  // The chosen chip stays even when the search finds nothing in its Kind, so it can be turned off.
  const groups = [...kinds, 'other' as const].filter(
    (group) => group === active || found.some((item) => groupOf(item) === group),
  );
  const shown = (active ? found.filter((item) => groupOf(item) === active) : found).toSorted(
    compareItems(today),
  );
  const sectionOf = (item: Item): Section => (isUrgent(item, today) ? 'eatSoon' : item.location);
  const sections = (['eatSoon', ...locations] as const).flatMap((section) => {
    const sectionItems = shown.filter((item) => sectionOf(item) === section);
    return sectionItems.length > 0 ? [{ section, items: sectionItems }] : [];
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
          {all.length > 0 && (
            <IonToolbar>
              <IonSearchbar
                value={search}
                placeholder="Rechercher"
                showCancelButton="focus"
                cancelButtonText="Annuler"
                onIonInput={(event) => setSearch(event.detail.value ?? '')}
              />
            </IonToolbar>
          )}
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
          {items.isSuccess && all.length === 0 && (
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
          {items.isSuccess && all.length > 0 && shown.length === 0 && (
            <div className="ion-padding ion-text-center">
              <p className="muted">Aucun article ne correspond à « {search.trim()} ».</p>
              <IonButton
                fill="outline"
                onClick={() => {
                  setSearch('');
                  setFilter(null);
                }}
              >
                Tout afficher
              </IonButton>
            </div>
          )}
          {items.isSuccess &&
            sections.map(({ section, items: sectionItems }) => (
              <Fragment key={section}>
                {(sections.length > 1 || section === 'eatSoon') && (
                  <h2 className="section-label">{sectionTitles[section]}</h2>
                )}
                <IonList inset>
                  {sectionItems.map((item) => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      today={today}
                      showLocation={section === 'eatSoon'}
                      onEdit={() => setEditing(item)}
                      onUse={() => startUsing(item)}
                    />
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
