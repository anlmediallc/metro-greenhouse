import type { AdminProduct } from './types';

export const PRODUCT_PAGE_SIZE = 10;

export interface ProductFilters {
  q: string;
  brand: string; // 'all' | '__none__' | brand id
  status: string; // 'all' | product_status_enum
  availability: string; // 'all' | product_availability_enum
  strength: string; // 'all' | '__none__' | product_strength_enum
}

export const NO_BRAND = '__none__';
export const NO_STRENGTH = '__none__';

export const DEFAULT_PRODUCT_FILTERS: ProductFilters = { q: '', brand: 'all', status: 'all', availability: 'all', strength: 'all' };

export function filterProducts(products: AdminProduct[], f: ProductFilters): AdminProduct[] {
  const q = f.q.trim().toLowerCase();
  return products.filter((p) => {
    if (f.status !== 'all' && p.status !== f.status) return false;
    if (f.availability !== 'all' && p.availability !== f.availability) return false;
    if (f.brand === NO_BRAND ? p.brand_id : f.brand !== 'all' && p.brand_id !== f.brand) return false;
    if (f.strength === NO_STRENGTH ? p.strength : f.strength !== 'all' && p.strength !== f.strength) return false;
    if (!q) return true;
    return [p.name, p.slug, p.brand_name, p.origin, p.short_description].some((v) => (v ?? '').toLowerCase().includes(q));
  });
}

export function paginate<T>(items: T[], page: number, pageSize = PRODUCT_PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * pageSize;
  return { page: current, pageCount, total: items.length, from: items.length ? start + 1 : 0, to: Math.min(start + pageSize, items.length), items: items.slice(start, start + pageSize) };
}

/** Distinct brands that appear on the loaded products, so no extra database read is needed. */
export function brandOptions(products: AdminProduct[]): { id: string; name: string }[] {
  const map = new Map<string, string>();
  for (const p of products) if (p.brand_id) map.set(p.brand_id, p.brand_name ?? 'Unnamed brand');
  return [...map].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/g, '');
}

/** Client-side hint only. The database UNIQUE constraint on products.slug remains the real enforcement. */
export function slugConflict(slug: string, products: AdminProduct[], currentId?: string): AdminProduct | undefined {
  const s = slug.trim().toLowerCase();
  return s ? products.find((p) => p.slug.toLowerCase() === s && p.id !== currentId) : undefined;
}
