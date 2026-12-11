import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { compareItems, expirationStatus } from '../../../shared/expiration';
import type { ExpirationStatus } from '../../../shared/expiration';
import type { Item } from '../../../shared/schemas/items';
import { Button } from '../../components/ui/button';
import { useToday } from '../../hooks/useToday';
import { errorMessage } from '../../lib/http';
import { itemsQuery } from './api';
import { formatDate } from './format';
import { ItemDrawer } from './ItemDrawer';

// `null` is a new Item; `undefined` means the drawer is closed.
type Editing = Item | null | undefined;

export function ItemsPage() {
  const items = useQuery(itemsQuery);
  const [editing, setEditing] = useState<Editing>(undefined);
  const today = useToday();

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 pt-6 pb-28">
      <h1 className="mb-4 text-2xl font-semibold">Garde-manger</h1>

      {items.isPending && <p className="text-muted-foreground">Chargement…</p>}
      {items.isError && (
        <div className="space-y-3">
          <p>{errorMessage(items.error)}</p>
          <Button variant="outline" className="h-11" onClick={() => void items.refetch()}>
            Réessayer
          </Button>
        </div>
      )}
      {items.isSuccess && items.data.length === 0 && (
        <p className="text-muted-foreground">
          Le garde-manger est vide. Ajoutez un premier article avec le bouton ci-dessous.
        </p>
      )}
      {items.isSuccess && items.data.length > 0 && (
        <ul className="divide-y rounded-xl border bg-card">
          {items.data.toSorted(compareItems).map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left"
                onClick={() => setEditing(item)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.name}</span>
                  {item.notes && (
                    <span className="block truncate text-sm text-muted-foreground">
                      {item.notes}
                    </span>
                  )}
                </span>
                <ExpirationLabel
                  date={item.expirationDate}
                  status={expirationStatus(item.expirationDate, today)}
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Button
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] h-14 rounded-full px-6 text-base shadow-lg"
        onClick={() => setEditing(null)}
      >
        <Plus className="size-5" />
        Ajouter
      </Button>

      <ItemDrawer
        item={editing}
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
      />
    </main>
  );
}

const statusStyles: Record<ExpirationStatus, string> = {
  expired: 'bg-expired-surface text-expired',
  expiringSoon: 'bg-warning-surface text-warning',
  fresh: 'text-muted-foreground',
  undated: 'text-muted-foreground',
};

function ExpirationLabel({ date, status }: { date: string | null; status: ExpirationStatus }) {
  return (
    <span className={`shrink-0 rounded-md px-2 py-1 text-right text-sm ${statusStyles[status]}`}>
      {status === 'expired' && <span className="block text-xs font-semibold">Expiré</span>}
      {status === 'expiringSoon' && <span className="block text-xs font-semibold">Bientôt</span>}
      {date ? formatDate(date) : 'Sans date'}
    </span>
  );
}
