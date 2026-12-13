import { describe, expect, it } from 'vitest';
import type { Item } from '../../../shared/schemas/items';
import { draftOf, inputOf, storedAtAfterMove } from './itemDraft';

const today = '2027-02-25';
const saved: Item = {
  id: '6f1c0a4e-6b7a-4d3e-9a51-2f3c4d5e6f70',
  name: 'Bouillon',
  notes: '',
  kind: null,
  location: 'freezer',
  storedAt: '2027-01-10',
  expirationDate: null,
  openedAt: null,
  quantity: 2,
  photoId: null,
  createdAt: '2027-01-10T12:00:00.000Z',
  updatedAt: '2027-01-10T12:00:00.000Z',
};

describe('draftOf', () => {
  it('starts a new Item with no Location, stored today, one unit', () => {
    expect(draftOf(null, today)).toMatchObject({ location: '', storedAt: today, quantity: 1 });
  });
});

describe('inputOf', () => {
  it('turns empty Kind and dates into none, and a cleared Stored Date into today', () => {
    const draft = { ...draftOf(saved, today), storedAt: '' };
    expect(inputOf(draft, today)).toMatchObject({
      kind: null,
      storedAt: today,
      expirationDate: null,
      openedAt: null,
    });
  });
});

describe('storedAtAfterMove', () => {
  it('starts a new Stored Date in a new Location and restores the saved one when moved back', () => {
    expect(storedAtAfterMove(saved, 'fridge', today)).toBe(today);
    expect(storedAtAfterMove(saved, 'freezer', today)).toBe(saved.storedAt);
  });

  it('stores a new Item today in any Location', () => {
    expect(storedAtAfterMove(null, 'cupboard', today)).toBe(today);
  });
});
