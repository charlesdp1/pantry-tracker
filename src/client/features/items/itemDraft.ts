import { locationSchema } from '../../../shared/schemas/items';
import type { Item, ItemInput, ItemLocation, Kind } from '../../../shared/schemas/items';

// The Item form's working copy. A form value cannot hold null, so '' stands for no Kind, no
// Location picked yet on a new Item, and no Expiration or Opened Date.
export type ItemDraft = {
  name: string;
  notes: string;
  kind: Kind | '';
  location: ItemLocation | '';
  storedAt: string;
  expirationDate: string;
  openedAt: string;
  quantity: number;
};

export function draftOf(item: Item | null, today: string): ItemDraft {
  return {
    name: item?.name ?? '',
    notes: item?.notes ?? '',
    kind: item?.kind ?? '',
    location: item?.location ?? '',
    storedAt: item?.storedAt ?? today,
    expirationDate: item?.expirationDate ?? '',
    openedAt: item?.openedAt ?? '',
    quantity: item?.quantity ?? 1,
  };
}

// A new Location starts a new Stored Date, still editable before saving; going back to the saved
// Location restores the saved one.
export function storedAtAfterMove(saved: Item | null, location: ItemLocation, today: string) {
  return saved && location === saved.location ? saved.storedAt : today;
}

// Throws without a Location: the form's validator refuses that before submitting.
export function inputOf(draft: ItemDraft, today: string): ItemInput {
  return {
    ...draft,
    kind: draft.kind || null,
    location: locationSchema.parse(draft.location),
    // A cleared date input means today rather than an error.
    storedAt: draft.storedAt || today,
    expirationDate: draft.expirationDate || null,
    openedAt: draft.openedAt || null,
  };
}
