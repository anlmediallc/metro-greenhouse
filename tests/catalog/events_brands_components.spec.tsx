// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type EventUI from '../../types/event';
import EventsBrowser from '../../components/events/EventsBrowser';
import EventShowcaseCard from '../../components/events/EventShowcaseCard';
import BrandDirectory from '../../components/brands/BrandDirectory';
import CatalogBrowser from '../../components/catalog/CatalogBrowser';
import type { BrandEntry } from '../../lib/brandDirectory';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const UUID = '22222222-2222-4222-8222-222222222222';
const events: EventUI[] = [
  { id: UUID, slug: 'tasting', title: 'Tasting Night', dateISO: '2026-03-05', time: '7:00 PM', location: 'In store', capacityLabel: '4 spots left', age21plus: true },
  { id: 'full-1', slug: 'full', title: 'Full Night', dateISO: '2026-03-06', capacityLabel: 'Sold out' },
  { id: 'old-1', slug: 'old', title: 'Old Night', dateISO: '2025-01-02', isPast: true },
];
const brands: BrandEntry[] = [
  { id: '1', name: 'Alpha', slug: 'alpha', productCount: 2 },
  { id: '2', name: 'Beta', slug: 'beta', description: 'Beta brand', productCount: 0 },
];

describe('events and brands components', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.style.overflow = '';
  });

  const click = (el: Element | null | undefined) => {
    if (!el) throw new Error('element not found');
    act(() => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };
  const btn = (text: string) => Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes(text));
  const titles = () => Array.from(container.querySelectorAll('article h3')).map((h) => h.textContent);
  const typeInto = (input: HTMLInputElement, value: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

  describe('EventsBrowser', () => {
    it('renders upcoming events (including full ones) with tab counts, SSR-safe', () => {
      expect(renderToString(<EventsBrowser events={events} requestsEnabled />)).toContain('Tasting Night');
      act(() => root.render(<EventsBrowser events={events} requestsEnabled />));
      expect(titles()).toEqual(['Tasting Night', 'Full Night']);
      expect(btn('UPCOMING')!.textContent).toContain('(2)');
      expect(btn('PAST')!.textContent).toContain('(1)');
    });

    it('switches to past events, which have no RSVP button', () => {
      act(() => root.render(<EventsBrowser events={events} requestsEnabled />));
      click(btn('PAST'));
      expect(titles()).toEqual(['Old Night']);
      expect(container.textContent).toContain('EVENT PASSED');
      expect(btn('RSVP NOW')).toBeUndefined();
    });

    it('shows empty states per tab', () => {
      act(() => root.render(<EventsBrowser events={[]} requestsEnabled />));
      expect(container.querySelector('[data-testid="events-empty"]')!.textContent).toContain('No upcoming events.');
      click(btn('PAST'));
      expect(container.querySelector('[data-testid="events-empty"]')!.textContent).toContain('No past events.');
    });

    it('opens the existing RSVP form for an available event and disables full events', () => {
      act(() => root.render(<EventsBrowser events={events} requestsEnabled />));
      expect((btn('EVENT FULL') as HTMLButtonElement).disabled).toBe(true);
      click(btn('RSVP NOW'));
      const dialog = document.querySelector('[role="dialog"]')!;
      expect(dialog.textContent).toContain('RSVP: Tasting Night');
      expect(dialog.querySelector('form')).not.toBeNull();
    });
  });

  describe('EventShowcaseCard', () => {
    it('shows derived date parts, 21+ badge and details', () => {
      act(() => root.render(<EventShowcaseCard event={events[0]} requestsEnabled onRSVP={() => {}} />));
      expect(container.querySelector('[data-testid="event-date"]')!.textContent).toContain('MAR');
      expect(container.textContent).toContain('21+');
      expect(container.textContent).toContain('7:00 PM');
      expect(container.textContent).toContain('4 spots left');
      expect(container.querySelector('article')!.id).toBe('event-tasting');
    });

    it('keeps RSVP disabled with an explanation for sample ids and never invents a date', () => {
      act(() => root.render(<EventShowcaseCard event={{ id: 'sample', slug: 's', title: 'S' }} requestsEnabled onRSVP={() => {}} />));
      expect((btn('RSVP NOW') as HTMLButtonElement).disabled).toBe(true);
      expect(container.textContent).toContain('Requests are disabled for sample content');
      expect(container.querySelector('[data-testid="event-date"]')!.textContent).toBe('DATE TBD');
    });

    it('does not enable RSVP without Supabase configuration', () => {
      act(() => root.render(<EventShowcaseCard event={events[0]} requestsEnabled={false} onRSVP={() => {}} />));
      expect((btn('RSVP NOW') as HTMLButtonElement).disabled).toBe(true);
    });
  });

  describe('BrandDirectory', () => {
    it('lists brands grouped by letter with real counts and catalog links', () => {
      expect(renderToString(<BrandDirectory brands={brands} />)).toContain('Alpha');
      act(() => root.render(<BrandDirectory brands={brands} />));
      const links = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
      expect(links).toEqual(['/catalog?brand=Alpha', '/catalog?brand=Beta']);
      expect(container.textContent).toContain('Beta brand');
      expect(container.textContent).toContain('PRODUCTS');
    });

    it('disables letters with no brands and filters by letter and search', () => {
      act(() => root.render(<BrandDirectory brands={brands} />));
      expect((btn('C') as HTMLButtonElement).disabled).toBe(true);
      click(Array.from(container.querySelectorAll('button')).find((b) => b.textContent === 'B'));
      expect(container.querySelectorAll('a')).toHaveLength(1);
      click(btn('ALL'));
      typeInto(container.querySelector('input[type="search"]') as HTMLInputElement, 'alp');
      expect(container.querySelectorAll('a')).toHaveLength(1);
      typeInto(container.querySelector('input[type="search"]') as HTMLInputElement, 'zzz');
      expect(container.querySelector('[data-testid="brands-no-results"]')).not.toBeNull();
      click(btn('Clear search'));
      expect(container.querySelectorAll('a')).toHaveLength(2);
    });
  });

  describe('CatalogBrowser initial brand', () => {
    const products = [
      { id: '1', slug: 'a', name: 'A1', brand: 'Alpha' },
      { id: '2', slug: 'b', name: 'B1', brand: 'Beta' },
    ];
    it('pre-selects a brand from the URL only when it exists', () => {
      act(() => root.render(<CatalogBrowser products={products} initialBrands={['Beta']} />));
      expect(titles()).toEqual(['B1']);
      act(() => root.render(<CatalogBrowser key="x" products={products} initialBrands={['Nope']} />));
      expect(titles()).toEqual(['A1', 'B1']);
    });
  });
});
