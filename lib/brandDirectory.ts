import type { BrandRow } from '../types/database/brand-row';
import type ProductUI from '../types/product';

export interface BrandEntry {
  id: string;
  name: string;
  slug: string;
  description?: string;
  /** Published products carrying this brand; undefined when product counts are unavailable. */
  productCount?: number;
}

export function buildBrandDirectory(brands: BrandRow[], products: ProductUI[] | null): BrandEntry[] {
  const counts = new Map<string, number>();
  for (const product of products ?? []) {
    if (product.brand) counts.set(product.brand, (counts.get(product.brand) ?? 0) + 1);
  }

  return brands
    .filter((brand) => !brand.deleted_at && brand.name.trim().length > 0)
    .map((brand) => ({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      description: brand.description ?? undefined,
      productCount: products ? (counts.get(brand.name) ?? 0) : undefined,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getBrandLetter(name: string): string {
  const first = name.trim().normalize('NFD').charAt(0).toUpperCase();
  return /^[A-Z]$/.test(first) ? first : '#';
}

export function filterBrands(brands: BrandEntry[], query: string, letter: string | null): BrandEntry[] {
  const normalized = query.trim().toLocaleLowerCase();
  return brands.filter((brand) => {
    if (normalized && !brand.name.toLocaleLowerCase().includes(normalized)) return false;
    if (letter && getBrandLetter(brand.name) !== letter) return false;
    return true;
  });
}

export function groupBrandsByLetter(brands: BrandEntry[]): [string, BrandEntry[]][] {
  const groups = new Map<string, BrandEntry[]>();
  for (const brand of brands) {
    const letter = getBrandLetter(brand.name);
    groups.set(letter, [...(groups.get(letter) ?? []), brand]);
  }
  return [...groups.entries()].sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)));
}

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
