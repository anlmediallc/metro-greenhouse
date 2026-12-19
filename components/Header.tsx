'use client';

import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import products from '../data/sample/products';

const navLinks = [
  { label: 'Collection', href: '/catalog' },
  { label: 'Humidor', href: '/humidor' },
  { label: 'Brands', href: '/brands' },
  { label: 'Events', href: '/events' },
  { label: 'Visit Us', href: '/visit' },
];

const linkClassName =
  'text-xs tracking-[0.12em] text-[var(--color-muted)] transition-colors hover:text-[var(--color-brass)] focus-visible:text-[var(--color-brass)]';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Scroll state is read only after mount so server and first client render match.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href: string) => {
    if (href.includes('#')) return false;
    const path = (pathname ?? '').replace(/\/$/, '');
    return path === href || path.startsWith(`${href}/`);
  };

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (normalizedQuery.length < 2) return [];

    return products
      .filter((product) =>
        `${product.brand ?? ''} ${product.name} ${product.origin ?? ''}`
          .toLocaleLowerCase()
          .includes(normalizedQuery),
      )
      .slice(0, 5);
  }, [query]);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const navigateToFirstResult = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && results[0]) {
      event.preventDefault();
      router.push(`/catalog/${results[0].slug}`);
      setSearchOpen(false);
    }
  };

  return (
    <header
      data-scrolled={scrolled ? 'true' : 'false'}
      className={`sticky top-0 z-50 border-b border-[var(--color-border)] text-[var(--color-ivory)] backdrop-blur-xl transition-colors duration-300 ${
        scrolled ? 'bg-[rgba(13,13,13,0.98)] shadow-[0_1px_0_rgba(184,150,90,0.25)]' : 'bg-[rgba(13,13,13,0.9)]'
      }`}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-[1440px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="shrink-0 text-2xl font-light text-[var(--color-ivory)]"
          style={{ fontFamily: 'var(--font-display)' }}
          aria-label="Prince Optimo home"
        >
          Prince <em className="text-[var(--color-brass)]">Optimo</em>
        </Link>

        <nav className="hidden items-center gap-5 xl:flex" aria-label="Main navigation">
          {navLinks.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              className={`${linkClassName} ${isActive(href) ? '!text-[var(--color-brass)]' : ''}`}
              aria-current={isActive(href) ? 'page' : undefined}
            >
              {label.toUpperCase()}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center text-[var(--color-muted)] transition-colors hover:text-[var(--color-brass)]"
            aria-label={searchOpen ? 'Close product search' : 'Search sample products'}
            aria-expanded={searchOpen}
            aria-controls="header-product-search"
            onClick={() => {
              setSearchOpen((open) => !open);
              setMenuOpen(false);
              setQuery('');
            }}
          >
            {searchOpen ? <X size={19} /> : <Search size={19} />}
          </button>
          <Link
            href="/visit"
            className="hidden border border-[var(--color-brass)] px-4 py-3 text-[10px] tracking-[0.14em] text-[var(--color-brass)] transition-colors hover:bg-[var(--color-brass)] hover:text-[var(--color-obsidian)] sm:inline-flex"
          >
            VISIT INFORMATION
          </Link>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center text-[var(--color-ivory)] xl:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => {
              setMenuOpen((open) => !open);
              setSearchOpen(false);
            }}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-[var(--color-border)] bg-[var(--color-obsidian)] px-5 py-4 sm:px-8 xl:hidden"
          aria-label="Mobile navigation"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-1">
            {navLinks.map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                className="border-b border-[var(--color-border)] py-4 text-xs tracking-[0.12em] text-[var(--color-muted)] transition-colors hover:text-[var(--color-brass)]"
                onClick={() => setMenuOpen(false)}
              >
                {label.toUpperCase()}
              </Link>
            ))}
          </div>
          <p className="mx-auto mt-4 max-w-[1440px] text-xs text-[var(--color-muted)]">
            Store hours, address, and contact details are pending verification.
          </p>
        </nav>
      )}

      {searchOpen && (
        <div
          id="header-product-search"
          className="absolute inset-x-0 top-full border-b border-[var(--color-border)] bg-[var(--color-charcoal)] px-5 py-5 shadow-2xl sm:px-8"
        >
          <div className="mx-auto max-w-3xl">
            <label htmlFor="header-search" className="mb-2 block text-xs tracking-[0.14em] text-[var(--color-brass)]">
              SEARCH DESIGN-PREVIEW PRODUCTS
            </label>
            <div className="flex items-center gap-3 border-b border-[var(--color-border)] py-2">
              <Search size={18} className="shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
              <input
                id="header-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={navigateToFirstResult}
                placeholder="Search by name, brand, or origin"
                autoComplete="off"
                className="w-full bg-transparent py-2 text-sm text-[var(--color-ivory)] placeholder:text-[var(--color-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="shrink-0 text-xs text-[var(--color-muted)] hover:text-[var(--color-ivory)]"
                >
                  CLEAR
                </button>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--color-muted)]">
              Search results use sample data only and do not represent current inventory.
            </p>
            {query.trim().length >= 2 && (
              <ul className="mt-3" aria-label="Matching sample products">
                {results.length ? (
                  results.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/catalog/${product.slug}`}
                        className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] py-3 text-sm text-[var(--color-ivory)] transition-colors hover:text-[var(--color-brass)]"
                      >
                        <span>
                          <span className="block">{product.name}</span>
                          <span className="mt-1 block text-xs text-[var(--color-muted)]">{product.brand} · Sample listing</span>
                        </span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </li>
                  ))
                ) : (
                  <li className="py-3 text-sm text-[var(--color-muted)]" role="status">
                    No matching sample products.
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
