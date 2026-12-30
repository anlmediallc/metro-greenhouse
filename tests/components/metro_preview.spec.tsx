// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('next/navigation', () => ({
  usePathname: () => '/menu',
  useRouter: () => ({ push: vi.fn() }),
}));

import { MetroCheckoutPreview, MetroCompliancePage, MetroFaqPage, MetroHomePage, MetroMenuPage, MetroProductDetailPage } from '../../components/metro/MetroPages';
import { METRO_PREVIEW_PRODUCTS } from '../../data/metroGreenhousePreview';
import { MetroWarnings } from '../../components/metro/MetroPublicChrome';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Metro Greenhouse preview', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  it('rotates the supplemental warning while retaining the fixed warning', () => {
    act(() => root.render(<MetroWarnings />));
    const fixedWarning =
      'For use only by persons 21 years of age and older. Keep out of reach of children and pets. If someone accidentally consumes cannabis, contact the Poison Center. Consume responsibly.';
    const initialWarning = container.querySelector('aside > div > p + p')?.textContent;
    expect(container.textContent).toContain(fixedWarning);

    act(() => vi.advanceTimersByTime(8_000));

    expect(container.querySelector('aside > div > p + p')?.textContent).not.toBe(initialWarning);
  });

  it('keeps checkout non-transactional and preserves the ID and age notices', () => {
    const html = renderToString(<MetroCheckoutPreview />);
    expect(html).toContain('valid government-issued photo ID will be required');
    expect(html).toContain('I confirm that I am 21 years of age or older.');
    expect(html).toContain('Ordering disabled');
    expect(html).toContain('disabled=""');
    expect(html).not.toMatch(/<form\b|type="submit"/);
  });

  it('gives the standalone FAQ route a page-level heading', () => {
    const html = renderToString(<MetroFaqPage />);
    expect(html).toContain('<h1');
    expect(html).toContain('Frequently asked questions');
  });

  it('includes a source-linked compliance assessment and marks license details pending', () => {
    const html = renderToString(<MetroCompliancePage />);
    expect(html).toContain('cannabis.ny.gov/au-retail-compliance-pack');
    expect(html).toContain('cannabis.ny.gov/part-129-guidance');
    expect(html).toContain('GREENLEAF CANNABIS INNOVATIONS INC.');
    expect(html).toContain('56-19 Metropolitan Avenue, Ridgewood, NY 11385, United States');
    expect(html).toContain('Pending OCM verification');
    expect(html).toContain('Not verified');
    expect(html).toContain('data.ny.gov/d/jskf-tt3q');
    expect(html).toContain('cannabis.ny.gov/dispensary-location-verification');
    expect(html).toContain('Proposed Retail Cannabis Dispensary at 56-19 Metropolitan Avenue');
    expect(html).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    expect(html).toContain('Planning reference only');
  });

  it('keeps verified and client-provided business fields centralized without private email', () => {
    expect(METRO_BUSINESS_INFO.storeName).toBe('METRO GREENHOUSE');
    expect(METRO_BUSINESS_INFO.legalEntity.name).toBe('GREENLEAF CANNABIS INNOVATIONS INC.');
    expect(METRO_BUSINESS_INFO.assumedName).toBe('METRO GREENHOUSE');
    expect(METRO_BUSINESS_INFO.legalEntity.dosId).toBe('7157016');
    expect(METRO_BUSINESS_INFO.legalEntity.entityType).toBe('Domestic Business Corporation');
    expect(METRO_BUSINESS_INFO.legalEntity.verificationStatus).toBe('Client-approved');
    expect(METRO_BUSINESS_INFO.proposedPremises.verificationStatus).toBe('Pending OCM verification');
    expect(METRO_BUSINESS_INFO.license.number).toBeNull();
    expect(METRO_BUSINESS_INFO.license.status).toBe('Not verified');
    expect(METRO_BUSINESS_INFO.publicContact.email).toBeNull();
    expect(METRO_BUSINESS_INFO.publicContact.phone).toBeNull();
    expect(METRO_BUSINESS_INFO.publicContact.hours).toBeNull();
    expect(METRO_BUSINESS_INFO).not.toHaveProperty('internalCoordinationEmail');
  });

  it('ships the exported binary category and flower assets at framework public paths', () => {
    const publicDir = join(process.cwd(), 'public');
    const categoryNames = ['flower', 'edibles', 'pre-rolls', 'concentrates', 'vapes', 'topicals'];
    for (const category of categoryNames) {
      const path = join(publicDir, 'dutchie', `category-${category}.webp`);
      expect(existsSync(path)).toBe(true);
      expect(readFileSync(path).subarray(0, 4).toString('hex')).toBe('52494646');
    }
    expect(existsSync(join(publicDir, 'metro-greenhouse.svg'))).toBe(true);
    const fullLogo = readFileSync(join(publicDir, 'metro-greenhouse-wordmark.svg'), 'utf8');
    const compactLogo = readFileSync(join(publicDir, 'metro-greenhouse-compact.svg'), 'utf8');
    expect(fullLogo).toContain('CANNABIS DISPENSARY');
    expect(fullLogo).toContain('#FF002F');
    expect(fullLogo).toContain('#8BDD00');
    expect(fullLogo).toContain('#E4C477');
    expect(compactLogo).toContain('#FFFFFF');
  });

  it('uses the flower photo on sample menu and product views and category photos on Home', () => {
    const home = renderToString(<MetroHomePage />);
    expect(home).toContain('category-flower.webp');
    expect(home).toContain('category-edibles.webp');
    expect(home).toContain('category-pre-rolls.webp');
    expect(home).toContain('category-concentrates.webp');
    expect(home).toContain('category-vapes.webp');
    expect(home).toContain('category-topicals.webp');

    const menu = renderToString(<MetroMenuPage />);
    expect(menu).toContain('category-flower.webp');

    const flower = METRO_PREVIEW_PRODUCTS.find((product) => product.slug === 'sample-flower');
    expect(flower).toBeDefined();
    const detail = renderToString(<MetroProductDetailPage product={flower!} />);
    expect(detail).toContain('category-flower.webp');
  });

  it('shows Edibles from the sample catalog instead of an empty state', () => {
    const html = renderToString(<MetroMenuPage initialCategory="Edibles" />);
    expect(html).toContain('Showing:');
    expect(html).toContain('Edibles');
    expect(html).toContain('Sample edible');
  });


  it('shows all sample products when the All filter is selected', () => {
    const html = renderToString(<MetroMenuPage initialCategory="All" />);
    expect(html).toContain('Sample flower');
    expect(html).toContain('Sample storage jar');
  });

  it('provides one sample for every homepage category and does not invent potency', () => {
    for (const category of ['Flower', 'Edibles', 'Pre-Rolls', 'Concentrates', 'Vapes', 'Topicals']) {
      const html = renderToString(<MetroMenuPage initialCategory={category} />);
      expect(html).toContain(`Showing:`);
      expect(html).toContain(category);
      expect(html).not.toContain('No sample');
    }

    for (const product of METRO_PREVIEW_PRODUCTS) {
      expect(product.thc).toBe('Not provided in this preview');
      expect(product.cbd).toBe('Not provided in this preview');
    }
  });

  it('renders every sample with before-tax and tax-inclusive sample prices', () => {
    for (const product of METRO_PREVIEW_PRODUCTS) {
      const html = renderToString(<MetroProductDetailPage product={product} />);
      expect(html).toContain('Before tax · sample');
      expect(html).toContain('Total including tax · sample');
      expect(html).toContain('Not provided in this preview');
      expect(html).toContain('Not for sale');
    }
  });

  it('creates detail content for every six homepage sample slugs', () => {
    for (const category of ['Flower', 'Edibles', 'Pre-Rolls', 'Concentrates', 'Vapes', 'Topicals']) {
      const product = METRO_PREVIEW_PRODUCTS.find((item) => item.category === category);
      expect(product).toBeDefined();
      const html = renderToString(<MetroProductDetailPage product={product!} />);
      expect(html).toContain(product!.name);
      expect(html).toContain(category);
    }
  });
});
