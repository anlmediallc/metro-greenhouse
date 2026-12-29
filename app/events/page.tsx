import type { Metadata } from 'next';
import EventsBrowser from '../../components/events/EventsBrowser';
import { getPublishedEvents } from '../../lib/services/publishedContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Events',
  description: 'Upcoming and past Metro Greenhouse events.',
};

export default async function EventsPage() {
  const result = await getPublishedEvents();

  return (
    <div className="min-h-screen bg-[var(--color-obsidian)]">
      <div className="border-b border-[var(--color-border)] bg-[var(--color-charcoal)]">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-20">
          <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">IN-STORE EVENTS</p>
          <h1 className="mb-6 font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem,5vw,4rem)' }}>
            Events at <em className="text-[var(--color-brass)]">Metro Greenhouse</em>
          </h1>
          <p className="max-w-xl text-base text-[var(--color-muted)]">Join tastings and in-store events.</p>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-20">
        {!result.success ? (
          <p role="status" className="border border-[var(--color-border)] p-6 text-sm text-[var(--color-muted)]">
            {result.message}
          </p>
        ) : (
          <EventsBrowser events={result.data} requestsEnabled={result.requestsEnabled} />
        )}
      </div>
    </div>
  );
}
