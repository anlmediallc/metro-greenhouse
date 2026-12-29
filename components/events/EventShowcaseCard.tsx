import React from 'react';
import { getCustomerRequestAvailability } from '../../lib/customerFlow';
import { getEventDateParts, isEventFull } from '../../lib/eventDisplay';
import type EventUI from '../../types/event';
import ImageFrame from '../media/ImageFrame';

export default function EventShowcaseCard({
  event,
  requestsEnabled = false,
  onRSVP,
}: {
  event: EventUI;
  requestsEnabled?: boolean;
  onRSVP?: (id: string) => void;
}) {
  const { id, slug, title, imageSrc, imageAlt, dateISO, time, shortDescription, location, capacityLabel, age21plus, isPast } = event;
  const full = isEventFull(event);
  const date = getEventDateParts(dateISO);
  const availability = getCustomerRequestAvailability(id, requestsEnabled);
  const canRSVP = !isPast && !full && !!onRSVP && availability.enabled;

  return (
    <article
      id={`event-${slug}`}
      className="group flex scroll-mt-24 flex-col border border-[var(--color-border)] bg-[var(--color-charcoal)] transition-colors duration-300 hover:border-[var(--color-brass)]"
    >
      <div className="relative overflow-hidden bg-[var(--color-cedar)]">
        <ImageFrame
          src={imageSrc}
          alt={imageAlt}
          fallbackAlt={title}
          aspectRatio="16 / 9"
          imgClassName={`transition-transform duration-700 group-hover:scale-105 ${isPast ? 'grayscale-[40%]' : ''}`}
        />
        <div className="pointer-events-none absolute inset-0 bg-[rgba(13,13,13,0.35)]" />
        {age21plus && (
          <span className="absolute left-3 top-3 border border-[var(--color-red)] bg-[var(--color-forest)] px-2 py-1 text-[10px] tracking-widest text-[var(--color-white)]">21+</span>
        )}
        {full && !isPast && (
          <span className="absolute right-3 top-3 bg-[var(--color-unavail)] px-2 py-1 text-[10px] tracking-widest text-[#f0c4ca]">SOLD OUT</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="mb-4 flex items-start gap-4">
          {date ? (
            <div className="min-w-[48px] border-b border-[var(--color-border)] pb-3 text-center" data-testid="event-date">
              <p
                className={`text-3xl font-light leading-none ${isPast ? 'text-[var(--color-muted)]' : 'text-[var(--color-brass)]'}`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {date.day}
              </p>
              <p className="mt-1 text-[10px] tracking-widest text-[var(--color-muted)]">{date.month}</p>
            </div>
          ) : (
            <div className="min-w-[48px] border-b border-[var(--color-border)] pb-3 text-center text-[10px] tracking-widest text-[var(--color-muted)]" data-testid="event-date">
              DATE TBD
            </div>
          )}
          <div>
            <h3
              className={`mb-1 text-xl font-light ${isPast ? 'text-[var(--color-muted)]' : 'text-[var(--color-ivory)]'}`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {title}
            </h3>
            {dateISO && <time dateTime={dateISO} className="sr-only">{dateISO}</time>}
            {time && <p className="text-xs text-[var(--color-muted)]">{time}</p>}
            {location ? (
              <p className="text-xs text-[var(--color-muted)]">{location}</p>
            ) : (
              <p className="text-xs text-[var(--color-muted)]">Location TBD</p>
            )}
          </div>
        </div>

        {shortDescription && <p className="mb-5 flex-1 text-sm leading-relaxed text-[#b0a89a]">{shortDescription}</p>}
        {capacityLabel && !isPast && (
          <p className={`mb-4 text-xs ${full ? 'text-[var(--color-unavail-text)]' : 'text-[var(--color-muted)]'}`}>{capacityLabel}</p>
        )}

        <div className="mt-auto">
          {isPast ? (
            <div className="border-t border-[var(--color-border)] py-3 text-center text-xs tracking-widest text-[var(--color-muted)]">EVENT PASSED</div>
          ) : (
            <>
              <button
                type="button"
                disabled={!canRSVP}
                onClick={() => onRSVP?.(id)}
                aria-describedby={!availability.enabled ? `rsvp-disabled-${id}` : undefined}
                className={`w-full py-3 text-xs tracking-[0.1em] transition-colors duration-150 disabled:cursor-not-allowed ${
                  full
                    ? 'border border-[var(--color-border)] text-[var(--color-muted)]'
                    : 'bg-[var(--color-gold)] text-[var(--color-forest)] hover:bg-[var(--color-brass-hover)] disabled:opacity-60 disabled:hover:bg-[var(--color-gold)]'
                }`}
              >
                {full ? 'EVENT FULL' : 'RSVP NOW'}
              </button>
              {!availability.enabled && (
                <p id={`rsvp-disabled-${id}`} className="mt-2 text-xs text-[var(--color-muted)]">
                  {availability.message}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
