// Business timezone handling for event times.
// Rule: the database stores UTC (timestamptz). Staff enter and read wall-clock times in the business timezone.
// America/New_York is the recommended default and is subject to owner confirmation.
export const BUSINESS_TIMEZONE = 'America/New_York';

const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

function partsIn(date: Date, timeZone: string): Record<string, string> {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  const out: Record<string, string> = {};
  for (const p of fmt.formatToParts(date)) out[p.type] = p.value;
  return out;
}

function toLocalInput(date: Date, timeZone: string): string {
  const p = partsIn(date, timeZone);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Wall-clock value of a UTC instant, as a datetime-local input value. Returns '' for empty or invalid input. */
export function utcIsoToLocalInput(iso: string | null | undefined, timeZone: string = BUSINESS_TIMEZONE): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : toLocalInput(d, timeZone);
}

/**
 * Converts a datetime-local value entered in the business timezone to a UTC ISO string.
 * Returns null for malformed values and for wall-clock times that do not exist (the spring-forward gap).
 * For the repeated hour in autumn the earlier instant is used.
 */
export function localInputToUtcIso(local: string | null | undefined, timeZone: string = BUSINESS_TIMEZONE): string | null {
  const m = local ? LOCAL_INPUT.exec(local.trim()) : null;
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as unknown as number[];
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  if (Number.isNaN(asUtc)) return null;

  // Zone offset (local wall clock minus UTC) at an instant; negative for New York.
  const offsetAt = (ms: number) => Date.parse(`${toLocalInput(new Date(ms), timeZone)}:00Z`) - ms;
  // First pass uses the offset at the naive instant, then refines once for DST boundaries.
  let guess = asUtc - offsetAt(asUtc);
  guess = asUtc - offsetAt(guess);
  const candidate = new Date(guess);
  const earlier = new Date(guess - 3600_000);
  const pick = toLocalInput(earlier, timeZone) === local!.trim() ? earlier : candidate;
  if (toLocalInput(pick, timeZone) !== local!.trim()) return null;
  return pick.toISOString();
}

/** Display string such as "2026-07-04 18:00 EDT". Returns an em dash for empty or invalid input. */
export function formatBusinessDateTime(iso: string | null | undefined, timeZone: string = BUSINESS_TIMEZONE): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = partsIn(d, timeZone);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute} ${p.timeZoneName}`;
}
