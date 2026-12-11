const dateFormat = new Intl.DateTimeFormat('fr-CA', { dateStyle: 'medium', timeZone: 'UTC' });

// The calendar day is built and read in UTC, so the viewer's time zone cannot shift it.
export function formatDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return dateFormat.format(Date.UTC(year, month - 1, date));
}
