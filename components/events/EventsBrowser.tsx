'use client';

import React, { useMemo, useState } from 'react';
import type EventUI from '../../types/event';
import { splitEvents } from '../../lib/eventDisplay';
import RSVPModal from '../ui/RSVPModal';
import EventShowcaseCard from './EventShowcaseCard';

type Tab = 'upcoming' | 'past';

export default function EventsBrowser({
  events,
  requestsEnabled,
}: {
  events: EventUI[];
  requestsEnabled: boolean;
}) {
  const [tab, setTab] = useState<Tab>('upcoming');
  const [selected, setSelected] = useState<EventUI | null>(null);
  const { upcoming, past } = useMemo(() => splitEvents(events), [events]);
  const list = tab === 'upcoming' ? upcoming : past;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'upcoming', label: 'UPCOMING', count: upcoming.length },
    { key: 'past', label: 'PAST', count: past.length },
  ];

  return (
    <>
      <div role="tablist" aria-label="Event timeframe" className="mb-12 flex border-b border-[var(--color-border)]">
        {tabs.map(({ key, label, count }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`events-tab-${key}`}
            aria-selected={tab === key}
            aria-controls="events-panel"
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-6 py-4 text-xs tracking-widest transition-colors duration-150 ${
              tab === key ? 'border-[var(--color-brass)] text-[var(--color-brass)]' : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ivory)]'
            }`}
          >
            {label} ({count})
          </button>
        ))}
      </div>

      <div role="tabpanel" id="events-panel" aria-labelledby={`events-tab-${tab}`}>
        {list.length === 0 ? (
          <div role="status" className="py-24 text-center" data-testid="events-empty">
            <p className="mb-3 text-3xl font-light text-[var(--color-muted)]" style={{ fontFamily: 'var(--font-display)' }}>
              {tab === 'upcoming' ? 'No upcoming events.' : 'No past events.'}
            </p>
            <p className="text-sm text-[var(--color-muted)]">
              {tab === 'upcoming' ? 'Please check back soon.' : 'Past events will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.map((event) => (
              <EventShowcaseCard key={event.id} event={event} requestsEnabled={requestsEnabled} onRSVP={() => setSelected(event)} />
            ))}
          </div>
        )}
      </div>

      <RSVPModal
        open={selected !== null}
        onClose={() => setSelected(null)}
        eventId={selected?.id ?? ''}
        eventTitle={selected?.title ?? ''}
        requestsEnabled={requestsEnabled}
      />
    </>
  );
}
