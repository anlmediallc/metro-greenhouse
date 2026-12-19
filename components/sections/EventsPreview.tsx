import React from 'react';
import SectionHeading from '../ui/SectionHeading';
import EventGrid from './EventGrid';
import type EventUI from '../../types/event';
import Link from 'next/link';

export interface EventsPreviewProps {
  events: EventUI[];
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  ctaLabel?: string;
  ctaHref?: string; // default '/events'
  variant?: 'standard' | 'featured' | 'compact' | 'past';
}

export default function EventsPreview({ events, title = 'Upcoming events', subtitle, ctaLabel = 'See all events', ctaHref = '/events', variant = 'standard' }: EventsPreviewProps) {
  return (
    <section>
      <SectionHeading title={title} subtitle={subtitle} />

      <EventGrid events={events} variant={variant} />

      {ctaHref && (
        <div className="mt-4">
          <Link href={ctaHref} className="text-[var(--color-brass)] underline" aria-label={String(ctaLabel)}>
            {ctaLabel}
          </Link>
        </div>
      )}
    </section>
  );
}
