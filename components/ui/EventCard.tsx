import React from 'react';
import Card from './Card';
import Button from './Button';
import { Badge } from './badge';
import type EventUI from '../../types/event';
import { cn } from './utils';
import Link from 'next/link';
import { getCustomerRequestAvailability } from '../../lib/customerFlow';

export type EventCardVariant = 'standard' | 'featured' | 'compact' | 'past';

export interface EventCardProps {
  event: EventUI;
  variant?: EventCardVariant;
  onRSVP?: (id: string) => void; // UI only
  requestsEnabled?: boolean;
}

export default function EventCard({
  event,
  variant = 'standard',
  onRSVP,
  requestsEnabled = false,
}: EventCardProps) {
  const { id, slug, imageSrc, imageAlt, dateISO, time, title, shortDescription, location, capacityLabel, age21plus, isPast } = event;

  const imageNode = (
    <div className={cn('bg-[var(--color-border)] aspect-[16/9] h-40')}>
      {imageSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc} alt={imageAlt ?? title} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[var(--color-muted)]">No image</div>
      )}
    </div>
  );

  const variantCls = variant === 'featured' ? 'border-2 border-[var(--color-brass)]' : variant === 'past' ? 'opacity-60' : '';

  const isFull = capacityLabel?.toLowerCase().includes('sold out') || capacityLabel?.toLowerCase().includes('sold out') || capacityLabel === 'Sold out' || capacityLabel === 'Event full';
  const rsvpAvailability = getCustomerRequestAvailability(id, requestsEnabled);

  return (
    <Card as="article" id={`event-${slug}`} className={variantCls}>
      {imageNode}
      <div className="p-3">
        {age21plus && <Badge variant="outline">21+</Badge>}
        <h3 className="text-sm font-semibold mt-2">{title}</h3>
        <div className="text-sm text-[var(--color-muted)]">
          {dateISO ? (
            <time dateTime={dateISO}>{dateISO}{time ? ` — ${time}` : ''}</time>
          ) : (
            <div className="text-xs text-[var(--color-muted)]">Date TBD</div>
          )}
          {location ? <div>{location}</div> : <div className="text-xs text-[var(--color-muted)]">Location TBD</div>}
          {capacityLabel && <div className="text-xs text-[var(--color-muted)]">{capacityLabel}</div>}
          {isPast && <div className="text-sm font-medium text-[var(--color-muted)]">Past event</div>}
          {isFull && <div className="text-sm font-medium text-[var(--color-muted)]">Event full</div>}
        </div>
        {shortDescription && <p className="mt-2 text-sm text-[var(--color-muted)]">{shortDescription}</p>}
        <div className="mt-3 flex items-center gap-3">
          <Link href={`/events#event-${slug}`} className="text-[var(--color-brass)] underline" aria-label={`Event details for ${title}`}>
            Details
          </Link>

          {!isPast && !isFull ? (
            <>
              <Button
                variant="brass"
                size="sm"
                onClick={() => onRSVP?.(id)}
                disabled={!onRSVP || !rsvpAvailability.enabled}
                aria-describedby={!rsvpAvailability.enabled ? `rsvp-disabled-${id}` : undefined}
              >
                RSVP
              </Button>
              {!rsvpAvailability.enabled && (
                <span id={`rsvp-disabled-${id}`} className="text-xs text-[var(--color-muted)]">
                  {rsvpAvailability.message}
                </span>
              )}
            </>
          ) : (
            <Button variant="outline" size="sm" disabled>
              {isPast ? 'Event passed' : 'Event full'}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
