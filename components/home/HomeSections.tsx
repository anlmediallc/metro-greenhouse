import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { BrandRow } from '../../types/database/brand-row';
import type EventUI from '../../types/event';
import type ProductUI from '../../types/product';
import CatalogProductCard from '../catalog/CatalogProductCard';
import { getEventDateParts, isEventFull } from '../../lib/eventDisplay';

export const HOME_PRODUCT_LIMIT = 3;
export const HOME_EVENT_LIMIT = 3;
export const HOME_BRAND_LIMIT = 12;

export function SectionTitle({
  eyebrow,
  children,
  description,
}: {
  eyebrow: string;
  children: ReactNode;
  description?: string;
}) {
  return (
    <div className="mb-10 max-w-2xl sm:mb-14">
      <p className="mb-3 text-[10px] tracking-[0.3em] text-[var(--color-brass)] sm:text-xs">{eyebrow}</p>
      <h2
        className="font-light leading-none text-[var(--color-ivory)]"
        style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.2rem,4vw,3.5rem)' }}
      >
        {children}
      </h2>
      {description && <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--color-muted)]">{description}</p>}
    </div>
  );
}

const sectionLink =
  'mb-12 hidden items-center gap-2 text-[10px] tracking-[0.15em] text-[var(--color-muted)] transition-colors hover:text-[var(--color-brass)] sm:inline-flex';
const statusText = 'mt-4 text-sm text-[var(--color-muted)]';

type Result<T> = { success: true; data: T } | { success: false; message: string };

export function ProductShowcase({
  id,
  eyebrow,
  title,
  description,
  linkLabel,
  products,
  emptyMessage,
  tone,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description: string;
  linkLabel: string;
  products: Result<ProductUI[]>;
  emptyMessage: string;
  tone: 'obsidian' | 'charcoal';
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 py-20 sm:py-24 ${tone === 'obsidian' ? 'bg-[var(--color-obsidian)]' : 'bg-[var(--color-charcoal)]'}`}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <SectionTitle eyebrow={eyebrow} description={description}>
            {title}
          </SectionTitle>
          <Link href="/catalog" className={sectionLink}>
            {linkLabel} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {!products.success ? (
          <p role="status" className={statusText}>{products.message}</p>
        ) : products.data.length === 0 ? (
          <p role="status" className={statusText}>{emptyMessage}</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.data.map((product) => (
              <CatalogProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function BrandStrip({ brands }: { brands: Result<BrandRow[]> }) {
  const visible = brands.success
    ? [...brands.data]
        .filter((brand) => brand.name.trim().length > 0)
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];
  const shown = visible.slice(0, HOME_BRAND_LIMIT);

  return (
    <section id="brands" className="scroll-mt-24 bg-[var(--color-obsidian)] py-20 sm:py-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="BRANDS WE CARRY" description="Brands associated with the current catalog.">
            A considered <em className="text-[var(--color-brass)]">brand directory</em>
          </SectionTitle>
          <Link href="/brands" className={sectionLink}>
            ALL BRANDS <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {!brands.success ? (
          <p role="status" className={statusText}>{brands.message}</p>
        ) : shown.length === 0 ? (
          <p role="status" className={statusText}>No published brands are currently available.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 border-l border-t border-[var(--color-border)] sm:grid-cols-3 lg:grid-cols-6">
              {shown.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/catalog?brand=${encodeURIComponent(brand.name)}`}
                  className="flex min-h-20 items-center justify-center border-b border-r border-[var(--color-border)] bg-[var(--color-charcoal)] px-3 py-4 text-center text-base italic text-[var(--color-muted)] transition-colors hover:bg-[var(--color-elevated)] hover:text-[var(--color-ivory)] sm:min-h-24 sm:text-lg"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {brand.name}
                </Link>
              ))}
            </div>
            {visible.length > shown.length && (
              <p className="mt-4 text-xs text-[var(--color-muted)]">
                Showing {shown.length} of {visible.length} brands.{' '}
                <Link href="/brands" className="text-[var(--color-brass)] hover:text-[var(--color-brass-hover)]">View the full directory</Link>
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function EventsPreviewSection({ events }: { events: Result<EventUI[]> }) {
  const upcoming = events.success ? events.data.filter((event) => !event.isPast).slice(0, HOME_EVENT_LIMIT) : [];

  return (
    <section id="events-preview" className="scroll-mt-24 bg-[var(--color-charcoal)] py-20 sm:py-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="UPCOMING" description="Join the published upcoming events.">
            In good <em className="text-[var(--color-brass)]">company</em>
          </SectionTitle>
          <Link href="/events" className={sectionLink}>
            ALL EVENTS <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {!events.success ? (
          <p role="status" className={statusText}>{events.message}</p>
        ) : upcoming.length === 0 ? (
          <p role="status" className={statusText}>No published upcoming events are currently available.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {upcoming.map((event) => {
              const date = getEventDateParts(event.dateISO);
              const full = isEventFull(event);
              return (
                <article
                  key={event.id}
                  className="flex flex-col border border-[var(--color-border)] bg-[var(--color-elevated)] p-6 transition-colors hover:border-[var(--color-brass)]"
                >
                  <div className="mb-4 flex items-start gap-4">
                    <div className="min-w-[48px] border-b border-[var(--color-border)] pb-3 text-center" data-testid="home-event-date">
                      {date ? (
                        <>
                          <p className="text-3xl font-light leading-none text-[var(--color-brass)]" style={{ fontFamily: 'var(--font-display)' }}>{date.day}</p>
                          <p className="mt-1 text-[10px] tracking-widest text-[var(--color-muted)]">{date.month}</p>
                        </>
                      ) : (
                        <p className="text-[10px] tracking-widest text-[var(--color-muted)]">DATE TBD</p>
                      )}
                    </div>
                    <div>
                      <h3 className="mb-1 text-2xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>{event.title}</h3>
                      {event.time && <p className="text-xs text-[var(--color-muted)]">{event.time}</p>}
                    </div>
                  </div>
                  <p className="mb-5 flex-1 text-sm leading-relaxed text-[var(--color-muted)]">
                    {event.shortDescription ?? event.location ?? 'Event details available on the events page.'}
                  </p>
                  {full && <p className="mb-3 text-xs text-[var(--color-unavail-text)]">{event.capacityLabel}</p>}
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-2 text-[10px] tracking-[0.14em] text-[var(--color-ivory)] transition-colors hover:text-[var(--color-brass)]"
                  >
                    VIEW EVENT INFO <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
