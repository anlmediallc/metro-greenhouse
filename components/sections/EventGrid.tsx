import React from 'react';
import EventCard from '../ui/EventCard';
import type EventUI from '../../types/event';
import { cn } from '../ui/utils';

export interface EventGridProps {
  events: EventUI[];
  variant?: 'standard' | 'featured' | 'compact' | 'past';
  onRSVP?: (id: string) => void;
  requestsEnabled?: boolean;
  className?: string;
}

export default function EventGrid({
  events,
  variant = 'standard',
  onRSVP,
  requestsEnabled = false,
  className,
}: EventGridProps) {
  return (
    <div className={cn('w-full', className)}>
      {events && events.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              variant={variant}
              onRSVP={onRSVP}
              requestsEnabled={requestsEnabled}
            />
          ))}
        </div>
      ) : (
        <div role="status" aria-live="polite">
          <div className="p-6 border rounded bg-[var(--color-charcoal)]">
            <h3 className="text-lg font-semibold">No events</h3>
            <p className="text-sm text-[var(--color-muted)] mt-2">There are no events to display.</p>
          </div>
        </div>
      )}
    </div>
  );
}
