// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: () => undefined }),
}));
import type ProductUI from '../../types/product';
import CatalogBrowser from '../../components/catalog/CatalogBrowser';
import { AvailabilityTag } from '../../components/catalog/CatalogProductCard';
import NotFound, { metadata as notFoundMetadata } from '../../app/not-found';
import ErrorPage from '../../app/error';
import RootLayout, { metadata as rootMetadata } from '../../app/layout';
import { metadata as homeMetadata } from '../../app/page';
import SEO from '../../components/SEO';
import nextConfig from '../../next.config.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const products = [
  { id: 'p1', slug: 'a', brand: 'Alpha', name: 'A One', availability: 'available' },
  { id: 'p2', slug: 'b', brand: 'Beta', name: 'B Two', availability: 'limited' },
] as ProductUI[];

describe('metadata and SEO', () => {
  it('root metadata uses the METRO GREENHOUSE brand and title template', () => {
    expect(JSON.stringify(rootMetadata)).toContain('METRO GREENHOUSE');
    expect(JSON.stringify(rootMetadata)).toContain('Ridgewood');
    expect((rootMetadata.title as { template: string }).template).toBe('%s | METRO GREENHOUSE');
    expect(JSON.stringify(rootMetadata)).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  });

  it('uses the live site origin for the homepage canonical without assigning it to other pages', () => {
    expect(rootMetadata.metadataBase?.toString()).toBe('https://metro-greenhouse.netlify.app/');
    expect(rootMetadata.alternates?.canonical).toBeUndefined();
    expect(homeMetadata.alternates?.canonical).toBe('/');
  });

  it('discourages search indexing and link following during the inspection preview', async () => {
    expect(rootMetadata.robots).toMatchObject({ index: false, follow: false });
    expect(notFoundMetadata.robots).toMatchObject({ index: false, follow: false });
    const rules = await nextConfig.headers();
    const globalRule = rules.find((rule: { source: string }) => rule.source === '/:path*');
    expect(globalRule?.headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
  });

  it('SEO component has no unverified location claim', () => {
    const html = renderToString(<SEO />);
    expect(html).not.toMatch(/Ridgewood|Queens/);
  });

  it('page titles do not repeat the site name already added by the template', () => {
    for (const file of ['app/humidor/page.tsx', 'app/brands/page.tsx', 'app/club/page.tsx', 'app/visit/page.tsx']) {
      expect(read(file)).not.toMatch(/title: '[^']*Prince Optimo'/);
    }
  });

  it('every public page exports metadata', () => {
    for (const file of ['app/catalog/page.tsx', 'app/events/page.tsx', 'app/brands/page.tsx', 'app/humidor/page.tsx', 'app/club/page.tsx', 'app/visit/page.tsx']) {
      expect(read(file)).toMatch(/export const metadata/);
    }
    expect(read('app/catalog/[slug]/page.tsx')).toMatch(/export async function generateMetadata/);
  });

  it('uses only the proposed Ridgewood location on the Metro landing page', () => {
    expect(read('app/page.tsx')).toContain('MetroHomePage');
    expect(read('data/metroGreenhouseBusiness.ts')).toContain('56-19 Metropolitan Avenue, Ridgewood, NY 11385, United States');
    for (const file of ['components/SEO.tsx', 'app/visit/page.tsx', 'app/humidor/page.tsx', 'components/Footer.tsx']) {
      expect(read(file)).not.toMatch(/Ridgewood|Queens/);
    }
  });
});

describe('global accessibility', () => {
  it('layout has a skip link targeting a focusable main landmark', () => {
    const html = renderToString(<RootLayout><p>x</p></RootLayout>);
    expect(html).toContain('href="#main-content"');
    expect(html).toMatch(/<main id="main-content" tabindex="-1"/);
    expect(html).toContain('lang="en"');
  });

  it('css has a solid focus ring and a reduced-motion rule', () => {
    const css = read('app/globals.css');
    expect(css).toMatch(/:focus-visible\s*{[^}]*outline:\s*2px solid var\(--color-brass\)/);
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('unavailable status uses the high-contrast text token', () => {
    const html = renderToString(<AvailabilityTag availability="unavailable" />);
    expect(html).toContain('--color-unavail-text');
    expect(read('design/tokens.css')).toContain('--color-unavail-text');
  });
});

describe('missing-page and error pages', () => {
  it('not-found has one h1, Metro links and is not indexed', () => {
    const html = renderToString(<NotFound />);
    expect(html.match(/<h1/g)).toHaveLength(1);
    for (const href of ['href="/"', 'href="/menu"', 'href="/contact"']) expect(html).toContain(href);
    expect(html).not.toMatch(/Prince Optimo|cigar|collection|events/i);
    expect(JSON.stringify(notFoundMetadata)).toContain('"index":false');
  });

  it('error page announces itself and offers a retry', () => {
    const html = renderToString(<ErrorPage error={new Error('x')} reset={() => undefined} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('TRY AGAIN');
    expect(html).not.toContain('x</');
    expect(html).not.toMatch(/Prince Optimo|cigar/i);
  });
});

describe('public route cleanup', () => {
  it('redirects retired public routes to Metro pages', async () => {
    const redirects = await nextConfig.redirects?.() ?? [];
    for (const redirect of [
      { source: '/brands/:path*', destination: '/menu/', permanent: true },
      { source: '/catalog/:path*', destination: '/menu/', permanent: true },
      { source: '/club/:path*', destination: '/about/', permanent: true },
      { source: '/events/:path*', destination: '/about/', permanent: true },
      { source: '/humidor/:path*', destination: '/menu/', permanent: true },
      { source: '/visit/:path*', destination: '/contact/', permanent: true },
    ]) {
      expect(redirects).toContainEqual(redirect);
    }
  });

  it('removes obsolete homepage anchors from legacy navigation', () => {
    for (const file of ['components/Header.tsx', 'components/Footer.tsx']) {
      expect(read(file)).not.toContain('/#new-arrivals');
      expect(read(file)).not.toContain('/#cigar-finder');
    }
  });

  it('uses Metro branding in customer-facing chrome and admin sign-in', () => {
    for (const file of [
      'components/PublicSiteChrome.tsx',
      'components/metro/MetroPublicChrome.tsx',
      'components/admin/AuthUi.tsx',
      'app/not-found.tsx',
      'app/error.tsx',
    ]) {
      expect(read(file)).not.toContain('Prince Optimo');
    }
  });
});

describe('catalog filter drawer keyboard behavior', () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<CatalogBrowser products={products} />));
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.style.overflow = '';
  });

  const opener = () => Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('FILTERS')) as HTMLButtonElement;
  const open = () => {
    opener().focus();
    act(() => opener().click());
  };

  it('moves focus into the drawer, locks scroll, and restores both on close', () => {
    open();
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    act(() => (container.querySelector('[aria-label="Close filters"]') as HTMLButtonElement).click());
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener());
  });

  it('closes on Escape', () => {
    open();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it('wraps Tab focus inside the drawer', () => {
    open();
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea'));
    items[items.length - 1].focus();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(items[0]);
    items[0].focus();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(items[items.length - 1]);
  });
});
