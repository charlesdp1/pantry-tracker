const expiringSoonDays = 7;

export type ExpirationStatus = 'expired' | 'expiringSoon' | 'fresh' | 'undated';

// Dates are calendar days (YYYY-MM-DD) compared in the viewer's local day, never UTC.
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
function addDays(day: string, days: number) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
}

// Soonest first; undated Items last, then by name.
export function compareItems(
  a: { expirationDate: string | null; name: string },
  b: { expirationDate: string | null; name: string },
) {
  if (a.expirationDate !== b.expirationDate) {
    if (!a.expirationDate) {
      return 1;
    }
    if (!b.expirationDate) {
      return -1;
    }
    return a.expirationDate < b.expirationDate ? -1 : 1;
  }
  return a.name.localeCompare(b.name, 'fr-CA');
}
