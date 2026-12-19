'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import type ProductUI from '../../types/product';
import CatalogProductCard from './CatalogProductCard';
import {
  AVAILABILITY_LABELS,
  EMPTY_FILTERS,
  SORT_OPTIONS,
  STRENGTH_LABELS,
  filterAndSortProducts,
  getFilterOptions,
  hasActiveFilters,
  type CatalogFilters,
  type CatalogSort,
} from '../../lib/catalogFilters';

type FilterKey = 'strengths' | 'brands' | 'origins' | 'availabilities';

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-5 border-b border-[var(--color-border)] pb-5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="mb-4 flex w-full items-center justify-between"
      >
        <span className="text-xs uppercase tracking-widest text-[var(--color-muted)]">{label}</span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`text-[var(--color-muted)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="flex flex-col gap-2">{children}</div>}
    </div>
  );
}

function OptionButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`border px-3 py-2 text-left text-xs transition-colors duration-150 ${
        active
          ? 'border-[var(--color-brass)] bg-[rgba(177,138,75,0.1)] text-[var(--color-brass)]'
          : 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ivory)]'
      }`}
    >
      {label}
    </button>
  );
}

export default function CatalogBrowser({
  products,
  initialBrands = [],
}: {
  products: ProductUI[];
  initialBrands?: string[];
}) {
  const [filters, setFilters] = useState<CatalogFilters>(() => ({
    ...EMPTY_FILTERS,
    // Only brands that exist in the loaded products can be pre-selected from the URL.
    brands: initialBrands.filter((brand) => products.some((product) => product.brand === brand)),
  }));
  const [sort, setSort] = useState<CatalogSort>('featured');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const panel = drawerRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusables = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []);
    focusables()[0]?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [drawerOpen]);

  const options = useMemo(() => getFilterOptions(products), [products]);
  const visible = useMemo(() => filterAndSortProducts(products, filters, sort), [products, filters, sort]);
  const filtersActive = hasActiveFilters(filters);

  const toggle = (key: FilterKey, value: string) =>
    setFilters((current) => ({
      ...current,
      [key]: current[key].includes(value) ? current[key].filter((v) => v !== value) : [...current[key], value],
    }));

  const clearAll = () => setFilters((current) => ({ ...EMPTY_FILTERS, query: current.query }));

  const sidebar = (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <p className="text-xs uppercase tracking-widest text-[var(--color-brass)]">Filters</p>
        {filtersActive && (
          <button type="button" onClick={clearAll} className="text-xs uppercase text-[var(--color-muted)] hover:text-[var(--color-ivory)]">
            Clear all
          </button>
        )}
      </div>
      {options.strengths.length > 0 && (
        <FilterSection label="Strength">
          {options.strengths.map((value) => (
            <OptionButton key={value} label={STRENGTH_LABELS[value]} active={filters.strengths.includes(value)} onClick={() => toggle('strengths', value)} />
          ))}
        </FilterSection>
      )}
      {options.brands.length > 0 && (
        <FilterSection label="Brand">
          {options.brands.map((value) => (
            <OptionButton key={value} label={value} active={filters.brands.includes(value)} onClick={() => toggle('brands', value)} />
          ))}
        </FilterSection>
      )}
      {options.origins.length > 0 && (
        <FilterSection label="Origin">
          {options.origins.map((value) => (
            <OptionButton key={value} label={value} active={filters.origins.includes(value)} onClick={() => toggle('origins', value)} />
          ))}
        </FilterSection>
      )}
      {options.availabilities.length > 0 && (
        <FilterSection label="Availability">
          {options.availabilities.map((value) => (
            <OptionButton key={value} label={AVAILABILITY_LABELS[value]} active={filters.availabilities.includes(value)} onClick={() => toggle('availabilities', value)} />
          ))}
        </FilterSection>
      )}
    </div>
  );

  const controlClass =
    'border border-[var(--color-border)] bg-[var(--color-charcoal)] px-4 py-3 text-sm text-[var(--color-ivory)] focus-visible:border-[var(--color-brass)]';

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search by brand or name…"
            value={filters.query}
            onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
            className={`${controlClass} w-full pl-10`}
          />
        </div>
        <div className="flex gap-3">
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(event) => setSort(event.target.value as CatalogSort)}
            className={controlClass}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-haspopup="dialog"
            className={`${controlClass} flex items-center gap-2 text-[var(--color-muted)] lg:hidden`}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            FILTERS
          </button>
        </div>
      </div>

      <p role="status" className="mb-8 text-xs text-[var(--color-muted)]">
        {visible.length} {visible.length === 1 ? 'cigar' : 'cigars'} shown
        {filtersActive && (
          <>
            {' · '}
            <button type="button" onClick={clearAll} className="text-[var(--color-brass)] hover:text-[var(--color-brass-hover)]">
              Clear filters
            </button>
          </>
        )}
      </p>

      <div className="flex gap-10">
        <aside className="hidden w-56 flex-none lg:block" aria-label="Filters">
          {sidebar}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <div className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} />
            <div ref={drawerRef} className="absolute bottom-0 right-0 top-0 w-80 max-w-full overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-charcoal)] p-6">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters"
                className="mb-4 ml-auto flex text-[var(--color-muted)]"
              >
                <X size={18} />
              </button>
              {sidebar}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="mt-4 w-full bg-[var(--color-brass)] py-3 text-sm tracking-widest text-[var(--color-obsidian)]"
              >
                SHOW {visible.length} RESULTS
              </button>
            </div>
          </div>
        )}

        <div className="flex-1">
          {visible.length === 0 ? (
            <div className="py-24 text-center" data-testid="catalog-no-results">
              <p className="mb-4 text-4xl font-light text-[var(--color-muted)]" style={{ fontFamily: 'var(--font-display)' }}>
                No results found.
              </p>
              <p className="mb-6 text-sm text-[var(--color-muted)]">Try adjusting your filters or search term.</p>
              <button
                type="button"
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="border border-[var(--color-border)] px-6 py-3 text-sm text-[var(--color-muted)] hover:text-[var(--color-ivory)]"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((product) => (
                <CatalogProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
