import { describe, expect, it } from 'vitest';
import { compareItems, daysBetween, expirationStatus } from './expiration';

describe('expirationStatus', () => {
  const today = '2027-02-25';

  it.each([
    ['2027-02-24', 'expired'],
    ['2027-02-25', 'expiringSoon'],
    ['2027-03-04', 'expiringSoon'],
    ['2027-03-05', 'fresh'],
    [null, 'undated'],
  ] as const)('%s is %s', (date, status) => {
    expect(expirationStatus(date, today)).toBe(status);
  });
});

describe('compareItems', () => {
  it('puts Expired and Expiring Soon Items first by date, then the longest stored', () => {
    const today = '2027-02-25';
    const items = [
      { name: 'Sauce récente', storedAt: '2027-01-20', expirationDate: null },
      { name: 'Lait', storedAt: '2027-02-24', expirationDate: '2027-03-01' },
      { name: 'Riz', storedAt: '2026-12-01', expirationDate: '2028-01-01' },
      { name: 'Sauce ancienne', storedAt: '2026-08-15', expirationDate: null },
      { name: 'Œufs', storedAt: '2027-02-10', expirationDate: '2027-02-20' },
    ];
    expect(items.toSorted(compareItems(today)).map(({ name }) => name)).toEqual([
      'Œufs',
      'Lait',
      'Sauce ancienne',
      'Riz',
      'Sauce récente',
    ]);
  });
});

describe('daysBetween', () => {
  it('counts calendar days across a month and a time change', () => {
    expect(daysBetween('2027-02-25', '2027-03-15')).toBe(18);
  });
});
