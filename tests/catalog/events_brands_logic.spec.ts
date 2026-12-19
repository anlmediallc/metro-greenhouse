import { describe, it, expect } from 'vitest';
import type { BrandRow } from '../../types/database/brand-row';
import type ProductUI from '../../types/product';
import { getEventDateParts, isEventFull, splitEvents } from '../../lib/eventDisplay';
import { buildBrandDirectory, filterBrands, getBrandLetter, groupBrandsByLetter } from '../../lib/brandDirectory';

const brand = (name: string, extra: Partial<BrandRow> = {}): BrandRow => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  description: null,
  logo_path: null,
  created_at: '',
  updated_at: '',
  deleted_at: null,
  ...extra,
});

describe('eventDisplay', () => {
  it('parses date parts without time-zone shifts', () => {
    expect(getEventDateParts('2026-03-05')).toEqual({ day: '5', month: 'MAR' });
    expect(getEventDateParts('2026-12-31')).toEqual({ day: '31', month: 'DEC' });
    expect(getEventDateParts(undefined)).toBeNull();
    expect(getEventDateParts('garbage')).toBeNull();
    expect(getEventDateParts('2026-13-01')).toBeNull();
  });

  it('detects full events from the capacity label', () => {
    expect(isEventFull({ capacityLabel: 'Sold out' })).toBe(true);
    expect(isEventFull({ capacityLabel: 'Event full' })).toBe(true);
    expect(isEventFull({ capacityLabel: '3 spots left' })).toBe(false);
    expect(isEventFull({})).toBe(false);
  });

  it('splits events into upcoming and past', () => {
    const events = [
      { id: '1', slug: 'a', title: 'A' },
      { id: '2', slug: 'b', title: 'B', isPast: true },
    ];
    const { upcoming, past } = splitEvents(events);
    expect(upcoming.map((e) => e.id)).toEqual(['1']);
    expect(past.map((e) => e.id)).toEqual(['2']);
  });
});

describe('brandDirectory', () => {
  const products = [{ id: '1', slug: 'p1', name: 'P1', brand: 'Acme' }, { id: '2', slug: 'p2', name: 'P2', brand: 'Acme' }] as ProductUI[];

  it('builds a sorted directory with real product counts and no deleted brands', () => {
    const entries = buildBrandDirectory(
      [brand('Zeta'), brand('Acme', { description: 'About' }), brand('Gone', { deleted_at: 'x' })],
      products,
    );
    expect(entries.map((e) => e.name)).toEqual(['Acme', 'Zeta']);
    expect(entries[0]).toMatchObject({ productCount: 2, description: 'About' });
    expect(entries[1].productCount).toBe(0);
  });

  it('omits counts when products are unavailable', () => {
    expect(buildBrandDirectory([brand('Acme')], null)[0].productCount).toBeUndefined();
  });

  it('groups by letter with non-letters last, and filters', () => {
    expect(getBrandLetter('Éclat')).toBe('E');
    expect(getBrandLetter('1876')).toBe('#');
    const entries = buildBrandDirectory([brand('1876'), brand('Beta'), brand('Alpha'), brand('Apex')], null);
    expect(groupBrandsByLetter(entries).map(([l, b]) => [l, b.length])).toEqual([['A', 2], ['B', 1], ['#', 1]]);
    expect(filterBrands(entries, 'ap', null).map((e) => e.name)).toEqual(['Apex']);
    expect(filterBrands(entries, '', 'A').map((e) => e.name)).toEqual(['Alpha', 'Apex']);
  });
});
