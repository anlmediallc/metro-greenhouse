import { describe, it, expect } from 'vitest';
import type ProductUI from '../../types/product';
import {
  EMPTY_FILTERS,
  filterAndSortProducts,
  getFilterOptions,
  hasActiveFilters,
} from '../../lib/catalogFilters';

const make = (overrides: Partial<ProductUI> & { id: string; name: string }): ProductUI => ({
  slug: overrides.id,
  ...overrides,
});

const products: ProductUI[] = [
  make({ id: 'a', name: 'Alpha', brand: 'Zeta Co', origin: 'Cuba', strength: 'full', priceCents: 3000, availability: 'available', staffPick: true }),
  make({ id: 'b', name: 'Bravo', brand: 'Acme', origin: 'Nicaragua', strength: 'mild', priceCents: 1000, availability: 'limited', isNew: true }),
  make({ id: 'c', name: 'Charlie', brand: 'Acme', origin: 'Cuba', strength: 'medium', callForPrice: true, availability: 'call' }),
  make({ id: 'd', name: 'Delta', origin: 'Honduras', priceCents: 2000, availability: 'unavailable' }),
];

const ids = (list: ProductUI[]) => list.map((p) => p.id);

describe('catalogFilters', () => {
  it('derives filter options only from the loaded products', () => {
    const options = getFilterOptions(products);
    expect(options.strengths).toEqual(['mild', 'medium', 'full']);
    expect(options.brands).toEqual(['Acme', 'Zeta Co']);
    expect(options.origins).toEqual(['Cuba', 'Honduras', 'Nicaragua']);
    expect(options.availabilities).toEqual(['available', 'limited', 'call', 'unavailable']);
    expect(getFilterOptions([])).toEqual({ strengths: [], brands: [], origins: [], availabilities: [] });
  });

  it('filters by search text across brand, name and origin', () => {
    expect(ids(filterAndSortProducts(products, { ...EMPTY_FILTERS, query: 'acme' }, 'az'))).toEqual(['b', 'c']);
    expect(ids(filterAndSortProducts(products, { ...EMPTY_FILTERS, query: 'honduras' }, 'az'))).toEqual(['d']);
  });

  it('combines filters with AND across groups and OR within a group', () => {
    const filters = { ...EMPTY_FILTERS, origins: ['Cuba'], strengths: ['full', 'medium'] };
    expect(ids(filterAndSortProducts(products, filters, 'az'))).toEqual(['a', 'c']);
    expect(ids(filterAndSortProducts(products, { ...filters, brands: ['Acme'] }, 'az'))).toEqual(['c']);
    expect(ids(filterAndSortProducts(products, { ...EMPTY_FILTERS, availabilities: ['limited'] }, 'az'))).toEqual(['b']);
  });

  it('sorts by price with unpriced products always last', () => {
    expect(ids(filterAndSortProducts(products, EMPTY_FILTERS, 'price-asc'))).toEqual(['b', 'd', 'a', 'c']);
    expect(ids(filterAndSortProducts(products, EMPTY_FILTERS, 'price-desc'))).toEqual(['a', 'd', 'b', 'c']);
  });

  it('sorts featured (staff picks first), newest and A–Z', () => {
    expect(ids(filterAndSortProducts(products, EMPTY_FILTERS, 'featured'))).toEqual(['a', 'b', 'c', 'd']);
    expect(ids(filterAndSortProducts(products, EMPTY_FILTERS, 'new'))[0]).toBe('b');
    expect(ids(filterAndSortProducts(products, EMPTY_FILTERS, 'az'))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('does not mutate the input list', () => {
    const copy = [...products];
    filterAndSortProducts(products, EMPTY_FILTERS, 'price-desc');
    expect(products).toEqual(copy);
  });

  it('reports active filters (search text alone does not count)', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: 'x' })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, brands: ['Acme'] })).toBe(true);
  });
});
