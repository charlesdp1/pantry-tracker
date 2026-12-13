const dateFormat = new Intl.DateTimeFormat('fr-CA', { dateStyle: 'medium', timeZone: 'UTC' });

// The calendar day is built and read in UTC, so the viewer's time zone cannot shift it.
export function formatDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return dateFormat.format(Date.UTC(year, month - 1, date));
}

// How long an Item has been stored: days for two weeks, weeks for two months, then months.
export function formatAge(days: number) {
  if (days < 14) {
    return `${days} j`;
  }
  if (days < 60) {
    return `${Math.floor(days / 7)} sem`;
  }
  // Rounded, so 8 weeks becomes 2 months rather than 1.
  return `${Math.round(days / 30.44)} mois`;
}

export function formatDaysLeft(daysLeft: number) {
  if (daysLeft === 0) {
    return 'Expire aujourd’hui';
  }
  const days = Math.abs(daysLeft);
  const count = `${days} jour${days > 1 ? 's' : ''}`;
  return daysLeft > 0 ? `${count} restant${days > 1 ? 's' : ''}` : `Expiré depuis ${count}`;
}
