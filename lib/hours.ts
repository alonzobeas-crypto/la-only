const LA_TZ = 'America/Los_Angeles';

function parseClock(token: string): number | null {
  const m = token.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!m) return null;
  let hour = parseInt(m[1], 10) % 12;
  const minute = m[2] ? parseInt(m[2], 10) : 0;
  if (/pm/i.test(m[3])) hour += 12;
  return hour * 60 + minute;
}

/**
 * Best-effort "open now" check against free-text hours like "8PM – 2AM" or "11AM – 2AM".
 * Returns null (unknown) for anything it can't parse, e.g. "Closed Mon".
 */
export function isOpenNow(hours: string | null, now: Date = new Date()): boolean | null {
  if (!hours) return null;
  const range = hours.split(/[–-]/).map((s) => s.trim());
  if (range.length !== 2) return null;

  const openMin = parseClock(range[0]);
  const closeMin = parseClock(range[1]);
  if (openMin === null || closeMin === null) return null;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: LA_TZ,
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(now);
  const laHour = parseInt(parts.find((p) => p.type === 'hour')!.value, 10) % 24;
  const laMinute = parseInt(parts.find((p) => p.type === 'minute')!.value, 10);
  const laMinutes = laHour * 60 + laMinute;

  // overnight window (e.g. 8PM–2AM) wraps past midnight
  if (closeMin <= openMin) {
    return laMinutes >= openMin || laMinutes < closeMin;
  }
  return laMinutes >= openMin && laMinutes < closeMin;
}
