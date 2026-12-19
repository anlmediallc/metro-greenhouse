import type { AdminEvent } from './types';

export const EVENT_PAGE_SIZE = 10;

export interface EventFilters {
  q: string;
  status: string; // 'all' | event_status_enum
  when: string; // 'all' | 'upcoming' | 'past' | 'undated'
}

export const DEFAULT_EVENT_FILTERS: EventFilters = { q: '', status: 'all', when: 'all' };

/** An event is "past" once its end (or, without an end, its start) is before `now`. */
export function eventWhen(event: AdminEvent, now: Date): 'upcoming' | 'past' | 'undated' {
  const ref = event.end_at || event.start_at;
  if (!ref) return 'undated';
  const t = new Date(ref).getTime();
  if (Number.isNaN(t)) return 'undated';
  return t >= now.getTime() ? 'upcoming' : 'past';
}

export function filterEvents(events: AdminEvent[], f: EventFilters, now: Date = new Date()): AdminEvent[] {
  const q = f.q.trim().toLowerCase();
  return events.filter((e) => {
    if (f.status !== 'all' && e.status !== f.status) return false;
    if (f.when !== 'all' && eventWhen(e, now) !== f.when) return false;
    if (!q) return true;
    return [e.title, e.slug, e.location, e.short_description].some((v) => (v ?? '').toLowerCase().includes(q));
  });
}

/** Client-side hint only. The database UNIQUE constraint on events.slug remains the real enforcement. */
export function eventSlugConflict(slug: string, events: AdminEvent[], currentId?: string): AdminEvent | undefined {
  const s = slug.trim().toLowerCase();
  return s ? events.find((e) => e.slug.toLowerCase() === s && e.id !== currentId) : undefined;
}

export function isValidDateTime(value: string | undefined): boolean {
  return !value || !Number.isNaN(new Date(value).getTime());
}
