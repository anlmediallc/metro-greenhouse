import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import type EventUI from '../../types/event';
import type ProductUI from '../../types/product';
import type { BrandRow } from '../../types/database/brand-row';
import {
  BrandStrip,
  EventsPreviewSection,
  ProductShowcase,
  HOME_BRAND_LIMIT,
  HOME_EVENT_LIMIT,
} from '../../components/home/HomeSections';

const product = (n: number): ProductUI => ({
  id: `p-${n}`,
  slug: `product-${n}`,
  brand: 'Alpha',
  name: `Product ${n}`,
  availability: 'available',
} as ProductUI);

const brand = (n: number, name = `Brand ${String(n).padStart(2, '0')}`): BrandRow => ({
  id: `b-${n}`, name, slug: `b-${n}`, description: null, logo_path: null,
  created_at: '', updated_at: '', deleted_at: null,
});

const event = (n: number, extra: Partial<EventUI> = {}): EventUI => ({
  id: `e-${n}`, slug: `event-${n}`, title: `Event ${n}`, dateISO: '2026-03-05', ...extra,
});

const showcase = (products: Parameters<typeof ProductShowcase>[0]['products']) =>
  renderToString(
    <ProductShowcase id="featured-products" tone="obsidian" eyebrow="E" title="T" description="D"
      linkLabel="VIEW CATALOG" products={products} emptyMessage="Nothing published." />,
  );

describe('homepage sections', () => {
  it('renders published products and a catalog link, keeping the section id', () => {
    const html = showcase({ success: true, data: [product(1), product(2)] });
    expect(html).toContain('id="featured-products"');
    expect(html).toContain('Product 1');
    expect(html).toContain('/catalog/product-2');
    expect(html).toContain('href="/catalog"');
  });

  it('shows empty and error states without cards', () => {
    const empty = showcase({ success: true, data: [] });
    expect(empty).toContain('Nothing published.');
    expect(empty).not.toContain('/catalog/product-');
    const failed = showcase({ success: false, message: 'Live content could not be loaded.' });
    expect(failed).toContain('Live content could not be loaded.');
  });

  it('links brands to the filtered catalog and to /brands', () => {
    const html = renderToString(<BrandStrip brands={{ success: true, data: [brand(1, 'La Flor & Co')] }} />);
    expect(html).toContain('id="brands"');
    expect(html).toContain('/catalog?brand=La%20Flor%20%26%20Co');
    expect(html).toContain('href="/brands"');
  });

  it('caps brands and points to the full directory', () => {
    const many = Array.from({ length: HOME_BRAND_LIMIT + 3 }, (_, i) => brand(i));
    const html = renderToString(<BrandStrip brands={{ success: true, data: many }} />);
    expect(html).toContain(`Brand ${String(HOME_BRAND_LIMIT - 1).padStart(2, '0')}`);
    expect(html).not.toContain(`Brand ${String(HOME_BRAND_LIMIT).padStart(2, '0')}`);
    expect(html).toContain('View the full directory');
  });

  it('shows brand empty and error states', () => {
    expect(renderToString(<BrandStrip brands={{ success: true, data: [] }} />)).toContain('No published brands');
    expect(renderToString(<BrandStrip brands={{ success: false, message: 'Brands down.' }} />)).toContain('Brands down.');
  });

  it('shows only upcoming events, capped, with date parts and an /events link', () => {
    const list = [
      event(1), event(2), event(3), event(4),
      event(9, { isPast: true, title: 'Past Gala' }),
    ];
    const html = renderToString(<EventsPreviewSection events={{ success: true, data: list }} />);
    expect(html).toContain('id="events-preview"');
    expect(html).not.toContain('Past Gala');
    expect(html.match(/data-testid="home-event-date"/g)).toHaveLength(HOME_EVENT_LIMIT);
    expect(html).not.toContain('Event 4');
    expect(html).toContain('href="/events"');
  });

  it('handles undated events, empty and error states', () => {
    const undated = renderToString(<EventsPreviewSection events={{ success: true, data: [event(1, { dateISO: undefined })] }} />);
    expect(undated).toContain('DATE TBD');
    expect(renderToString(<EventsPreviewSection events={{ success: true, data: [event(1, { isPast: true })] }} />))
      .toContain('No published upcoming events');
    expect(renderToString(<EventsPreviewSection events={{ success: false, message: 'Events down.' }} />))
      .toContain('Events down.');
  });

  it('is deterministic for hydration (identical output on repeated renders)', () => {
    const el = <EventsPreviewSection events={{ success: true, data: [event(1)] }} />;
    expect(renderToString(el)).toBe(renderToString(el));
  });
});
