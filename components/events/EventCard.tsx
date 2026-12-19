import UIEventCard from '../../components/ui/EventCard';
import type EventUI from '../../types/event';

export default function EventCard({ event }: { event?: { title?: string; short?: string; slug?: string; } }) {
  const e: EventUI = event
    ? {
        id: event.slug ?? 'legacy',
        slug: event.slug ?? 'legacy',
        title: event.title ?? 'Event Title',
        shortDescription: event.short ?? undefined,
      }
    : { id: 'legacy', slug: 'legacy', title: 'Event Title' };

  return <UIEventCard event={e} variant="standard" />;
}
