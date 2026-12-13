export const expiringSoonDays = 7;

export type ExpirationStatus = 'expired' | 'expiringSoon' | 'fresh' | 'undated';

type DatedStatus = Exclude<ExpirationStatus, 'undated'>;

// Dates are calendar days (YYYY-MM-DD) compared in the viewer's local day, never UTC.
export function expirationStatus(expirationDate: string, today: string): DatedStatus;
export function expirationStatus(expirationDate: string | null, today: string): ExpirationStatus;
export function expirationStatus(expirationDate: string | null, today: string): ExpirationStatus {
  if (!expirationDate) {
    return 'undated';
  }
  if (expirationDate < today) {
    return 'expired';
  }
  return expirationDate <= addDays(today, expiringSoonDays) ? 'expiringSoon' : 'fresh';
}

const pad = (value: number) => String(value).padStart(2, '0');

export function localDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Calendar arithmetic in UTC on both ends, so no time zone can shift the day. Temporal.PlainDate
// would say this directly, but Safari lacks it.
const dayMs = 24 * 60 * 60 * 1000;

const utcDay = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
};

export function addDays(day: string, days: number) {
  return new Date(utcDay(day) + days * dayMs).toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((utcDay(to) - utcDay(from)) / dayMs);

export const fullFreshnessDays = 30;

export type Freshness = { daysLeft: number; fill: number; status: DatedStatus };

export function freshness(expirationDate: string | null, today: string): Freshness | null {
  if (!expirationDate) {
    return null;
  }
  const daysLeft = daysBetween(today, expirationDate);
  return {
    daysLeft,
    fill: Math.min(1, Math.max(0, daysLeft / fullFreshnessDays)),
    status: expirationStatus(expirationDate, today),
  };
}

const keepsOpenDays = [3, 5, 7, 14, 21, 28];

export type Opening = { openedAt: string; expirationDate: string };

// The durations offered when Opening an Item. Opening never pushes the Expiration Date later, so a
// duration ending on or after the current one would leave it unchanged: those collapse into a single
// choice that keeps it (`days: null`).
export function openingChoices(
  expirationDate: string | null,
  today: string,
): Array<{ days: number | null; opening: Opening }> {
  const shortening = keepsOpenDays.flatMap((days) => {
    const keepsUntil = addDays(today, days);
    return !expirationDate || keepsUntil < expirationDate
      ? [{ days, opening: { openedAt: today, expirationDate: keepsUntil } }]
      : [];
  });
  if (!expirationDate || shortening.length === keepsOpenDays.length) {
    return shortening;
  }
  return [...shortening, { days: null, opening: { openedAt: today, expirationDate } }];
}

type Sortable = { expirationDate: string | null; storedAt: string; name: string };

export const isUrgent = (item: { expirationDate: string | null }, today: string) => {
  const status = expirationStatus(item.expirationDate, today);
  return status === 'expired' || status === 'expiringSoon';
};

// Expired and Expiring Soon Items first, soonest first; then the rest, longest stored first.
export const compareItems = (today: string) => (a: Sortable, b: Sortable) => {
  const urgentA = isUrgent(a, today);
  const urgentB = isUrgent(b, today);
  if (urgentA !== urgentB) {
    return urgentA ? -1 : 1;
  }
  // An urgent Item always has an Expiration Date.
  const key = (item: Sortable) => (urgentA ? (item.expirationDate ?? '') : item.storedAt);
  if (key(a) !== key(b)) {
    return key(a) < key(b) ? -1 : 1;
  }
  return a.name.localeCompare(b.name, 'fr-CA');
};
