import type { AdminBrand } from './types';

export const BRAND_PAGE_SIZE = 10;

export interface BrandFilters {
  q: string;
  description: string; // 'all' | 'with' | 'without'
  logo: string; // 'all' | 'with' | 'without'
}

export const DEFAULT_BRAND_FILTERS: BrandFilters = { q: '', description: 'all', logo: 'all' };

function presence(value: string | null | undefined, mode: string): boolean {
  const has = Boolean(value && value.trim());
  return mode === 'all' || (mode === 'with' ? has : !has);
}

export function filterBrands(brands: AdminBrand[], f: BrandFilters): AdminBrand[] {
  const q = f.q.trim().toLowerCase();
  return brands.filter((b) => {
    if (!presence(b.description, f.description)) return false;
    if (!presence(b.logo_path, f.logo)) return false;
    if (!q) return true;
    return [b.name, b.slug, b.description].some((v) => (v ?? '').toLowerCase().includes(q));
  });
}

/** Client-side hint only. The database UNIQUE constraint on brands.slug remains the real enforcement. */
export function brandSlugConflict(slug: string, brands: AdminBrand[], currentId?: string): AdminBrand | undefined {
  const s = slug.trim().toLowerCase();
  return s ? brands.find((b) => b.slug.toLowerCase() === s && b.id !== currentId) : undefined;
}
