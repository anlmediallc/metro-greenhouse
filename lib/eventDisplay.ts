import type EventUI from '../types/event';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Parses the YYYY-MM-DD string directly so server and client never disagree through time zones.
export function getEventDateParts(dateISO?: string): { day: string; month: string } | null {
  const match = dateISO?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return null;
  return { day: String(Number(match[3])), month };
}

export function isEventFull(event: Pick<EventUI, 'capacityLabel'>): boolean {
  return !!event.capacityLabel && /sold out|event full/i.test(event.capacityLabel);
}

export function splitEvents(events: EventUI[]): { upcoming: EventUI[]; past: EventUI[] } {
  return {
    upcoming: events.filter((event) => !event.isPast),
    past: events.filter((event) => event.isPast),
  };
}
