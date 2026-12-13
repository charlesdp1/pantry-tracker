import { describe, expect, it } from 'vitest';
import {
  compareItems,
  daysBetween,
  expirationStatus,
  freshness,
  openingChoices,
} from './expiration';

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

describe('freshness', () => {
  const today = '2027-02-25';

  it.each([
    ['2027-04-01', 35, 1, 'fresh'],
    ['2027-03-27', 30, 1, 'fresh'],
    ['2027-03-12', 15, 0.5, 'fresh'],
    ['2027-02-25', 0, 0, 'expiringSoon'],
    ['2027-02-20', -5, 0, 'expired'],
  ] as const)('%s leaves %i days, filled %f, %s', (date, daysLeft, fill, status) => {
    expect(freshness(date, today)).toEqual({ daysLeft, fill, status });
  });

  it('has none without an Expiration Date', () => {
    expect(freshness(null, today)).toBeNull();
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

describe('openingChoices', () => {
  const today = '2027-02-25';
  const offered = (expirationDate: string | null) =>
    openingChoices(expirationDate, today).map(({ days, opening }) => [
      days,
      opening.expirationDate,
    ]);

  it('offers every duration when none reaches the Expiration Date', () => {
    expect(offered(null)).toHaveLength(6);
    expect(offered('2027-04-01').at(-1)).toEqual([28, '2027-03-25']);
  });

  it('collapses durations reaching the Expiration Date into keeping it', () => {
    expect(offered('2027-03-04')).toEqual([
      [3, '2027-02-28'],
      [5, '2027-03-02'],
      [null, '2027-03-04'],
    ]);
    expect(offered(today)).toEqual([[null, today]]);
  });

  it('records today as the Opened Date for every choice', () => {
    for (const { opening } of openingChoices('2027-03-04', today)) {
      expect(opening.openedAt).toBe(today);
    }
  });
});
