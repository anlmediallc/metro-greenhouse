'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import {
  ALPHABET,
  filterBrands,
  getBrandLetter,
  groupBrandsByLetter,
  type BrandEntry,
} from '../../lib/brandDirectory';

export default function BrandDirectory({ brands }: { brands: BrandEntry[] }) {
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState<string | null>(null);

  const presentLetters = useMemo(() => new Set(brands.map((brand) => getBrandLetter(brand.name))), [brands]);
  const groups = useMemo(() => groupBrandsByLetter(filterBrands(brands, query, letter)), [brands, query, letter]);
  const reset = () => {
    setQuery('');
    setLetter(null);
  };

  const letterClass = (active: boolean, present: boolean) =>
    `h-8 w-8 border text-xs transition-colors duration-150 ${
      active
        ? 'border-[var(--color-brass)] bg-[rgba(177,138,75,0.1)] text-[var(--color-brass)]'
        : present
          ? 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ivory)]'
          : 'cursor-default border-[var(--color-border)] text-[#3A3530]'
    }`;

  return (
    <>
      <div className="relative mb-10 max-w-md">
        <Search size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
        <input
          type="search"
          aria-label="Search brands"
          placeholder="Search brands…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLetter(null);
          }}
          className="w-full border border-[var(--color-border)] bg-[var(--color-elevated)] py-3 pl-10 pr-4 text-sm text-[var(--color-ivory)] focus-visible:border-[var(--color-brass)]"
        />
      </div>

      <div className="mb-12 flex flex-wrap gap-1" role="group" aria-label="Filter brands by letter">
        <button type="button" aria-pressed={letter === null} onClick={() => setLetter(null)} className={`${letterClass(letter === null, true)} w-auto px-2`}>
          ALL
        </button>
        {ALPHABET.map((l) => (
          <button
            key={l}
            type="button"
            disabled={!presentLetters.has(l)}
            aria-pressed={letter === l}
            onClick={() => setLetter(letter === l ? null : l)}
            className={letterClass(letter === l, presentLetters.has(l))}
          >
            {l}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div role="status" className="py-24 text-center" data-testid="brands-no-results">
          <p className="mb-4 text-3xl font-light text-[var(--color-muted)]" style={{ fontFamily: 'var(--font-display)' }}>
            No brands found.
          </p>
          <button type="button" onClick={reset} className="text-sm text-[var(--color-brass)]">
            Clear search
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {groups.map(([group, entries]) => (
            <section key={group} aria-label={`Brands starting with ${group}`}>
              <div className="mb-5 flex items-center gap-5">
                <span className="text-4xl font-light text-[var(--color-brass)]" style={{ fontFamily: 'var(--font-display)' }}>
                  {group}
                </span>
                <div className="h-px flex-1 bg-[var(--color-border)]" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {entries.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/catalog?brand=${encodeURIComponent(brand.name)}`}
                    className="flex items-center justify-between border border-[var(--color-border)] bg-[var(--color-charcoal)] p-5 transition-colors duration-200 hover:border-[var(--color-brass)]"
                  >
                    <div>
                      <p className="mb-0.5 text-lg font-light italic text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
                        {brand.name}
                      </p>
                      {brand.description && <p className="line-clamp-2 text-xs text-[var(--color-muted)]">{brand.description}</p>}
                    </div>
                    {typeof brand.productCount === 'number' && (
                      <div className="ml-4 text-right">
                        <p className="text-lg font-light text-[var(--color-brass)]" style={{ fontFamily: 'var(--font-display)' }}>
                          {brand.productCount}
                        </p>
                        <p className="text-[10px] tracking-widest text-[var(--color-muted)]">
                          {brand.productCount === 1 ? 'PRODUCT' : 'PRODUCTS'}
                        </p>
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
