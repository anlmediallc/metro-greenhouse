import type ProductUI from '../types/product';

export type CatalogSort = 'featured' | 'new' | 'price-asc' | 'price-desc' | 'az';

export interface CatalogFilters {
  query: string;
  strengths: string[];
  brands: string[];
  origins: string[];
  availabilities: string[];
}

export const EMPTY_FILTERS: CatalogFilters = {
  query: '',
  strengths: [],
  brands: [],
  origins: [],
  availabilities: [],
};

export const STRENGTH_ORDER = ['mild', 'medium', 'medium-full', 'full'] as const;

export const STRENGTH_LABELS: Record<string, string> = {
  mild: 'Mild',
  medium: 'Medium',
  'medium-full': 'Medium-Full',
  full: 'Full',
};

export const AVAILABILITY_ORDER = ['available', 'limited', 'call', 'unavailable'] as const;

export const AVAILABILITY_LABELS: Record<string, string> = {
  available: 'In stock',
  limited: 'Limited',
  call: 'Call to confirm',
  unavailable: 'Unavailable',
};

export const SORT_OPTIONS: { value: CatalogSort; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'new', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'az', label: 'A–Z' },
];

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return (
    filters.strengths.length + filters.brands.length + filters.origins.length + filters.availabilities.length > 0
  );
}

function uniqueSorted(values: (string | undefined)[]): string[] {
  return [...new Set(values.filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b));
}

// Filter options come only from the products actually loaded, never from static data.
export function getFilterOptions(products: ProductUI[]) {
  return {
    strengths: STRENGTH_ORDER.filter((s) => products.some((p) => p.strength === s)) as string[],
    brands: uniqueSorted(products.map((p) => p.brand)),
    origins: uniqueSorted(products.map((p) => p.origin)),
    availabilities: AVAILABILITY_ORDER.filter((a) => products.some((p) => (p.availability ?? 'available') === a)) as string[],
  };
}

function matches(products: ProductUI[], filters: CatalogFilters): ProductUI[] {
  const query = filters.query.trim().toLocaleLowerCase();
  return products.filter((p) => {
    if (query && !`${p.brand ?? ''} ${p.name} ${p.origin ?? ''}`.toLocaleLowerCase().includes(query)) return false;
    if (filters.strengths.length && (!p.strength || !filters.strengths.includes(p.strength))) return false;
    if (filters.brands.length && (!p.brand || !filters.brands.includes(p.brand))) return false;
    if (filters.origins.length && (!p.origin || !filters.origins.includes(p.origin))) return false;
    if (filters.availabilities.length && !filters.availabilities.includes(p.availability ?? 'available')) return false;
    return true;
  });
}

// Products without a numeric price (call for price / missing) always sort last.
function comparePrice(a: ProductUI, b: ProductUI, direction: 1 | -1): number {
  const aPriced = typeof a.priceCents === 'number' && !a.callForPrice;
  const bPriced = typeof b.priceCents === 'number' && !b.callForPrice;
  if (!aPriced && !bPriced) return 0;
  if (!aPriced) return 1;
  if (!bPriced) return -1;
  return direction * ((a.priceCents as number) - (b.priceCents as number));
}

export function filterAndSortProducts(
  products: ProductUI[],
  filters: CatalogFilters,
  sort: CatalogSort,
): ProductUI[] {
  const list = matches(products, filters);
  const byName = (a: ProductUI, b: ProductUI) => a.name.localeCompare(b.name);
  const flag = (value?: boolean) => (value ? 0 : 1);

  switch (sort) {
    case 'new':
      return [...list].sort((a, b) => flag(a.isNew) - flag(b.isNew) || byName(a, b));
    case 'price-asc':
      return [...list].sort((a, b) => comparePrice(a, b, 1) || byName(a, b));
    case 'price-desc':
      return [...list].sort((a, b) => comparePrice(a, b, -1) || byName(a, b));
    case 'az':
      return [...list].sort(byName);
    case 'featured':
    default:
      return [...list].sort((a, b) => flag(a.staffPick) - flag(b.staffPick) || byName(a, b));
  }
}
