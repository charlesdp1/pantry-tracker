import { describe, expect, it } from 'vitest';
import { compareItems, expirationStatus } from './expiration';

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
  it('sorts soonest first, undated last, then by name', () => {
    const items = [
      { name: 'Sel', expirationDate: null },
      { name: 'Lait', expirationDate: '2027-03-01' },
      { name: 'Beurre', expirationDate: '2027-03-01' },
      { name: 'Œufs', expirationDate: '2027-02-20' },
    ];
    expect(items.toSorted(compareItems).map(({ name }) => name)).toEqual([
      'Œufs',
      'Beurre',
      'Lait',
      'Sel',
    ]);
  });
});
