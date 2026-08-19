const LA_TZ = 'America/Los_Angeles';

/** Today's date in LA local time, as YYYY-MM-DD. Comments/events are scoped to this. */
export function laToday(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: LA_TZ });
}

/** Whether a given YYYY-MM-DD date string is "tonight" in LA. */
export function isLaToday(dateStr: string): boolean {
  return dateStr === laToday();
}

/** Format an LA date string for the "past nights" archive list. */
export function formatLaDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
}
