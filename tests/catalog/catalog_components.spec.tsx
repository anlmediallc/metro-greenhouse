// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type ProductUI from '../../types/product';
import CatalogBrowser from '../../components/catalog/CatalogBrowser';
import CatalogProductCard from '../../components/catalog/CatalogProductCard';
import ProductGallery from '../../components/catalog/ProductGallery';
import QuantityHold from '../../components/catalog/QuantityHold';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const UUID = '11111111-1111-4111-8111-111111111111';

const products: ProductUI[] = [
  { id: UUID, slug: 'alpha', name: 'Alpha', brand: 'Acme', origin: 'Cuba', strength: 'full', priceCents: 3000, availability: 'available', isNew: true },
  { id: '2', slug: 'bravo', name: 'Bravo', brand: 'Zeta', origin: 'Honduras', strength: 'mild', priceCents: 1000, availability: 'limited' },
  { id: '3', slug: 'charlie', name: 'Charlie', brand: 'Zeta', origin: 'Cuba', callForPrice: true, availability: 'call' },
];

describe('catalog components', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.style.overflow = '';
  });

  const click = (el: Element | null | undefined) => {
    if (!el) throw new Error('element not found');
    act(() => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  };
  const cardNames = () => Array.from(container.querySelectorAll('article h3')).map((h) => h.textContent);
  const button = (text: string) =>
    Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);

  describe('CatalogBrowser', () => {
    it('renders all products with a result count (SSR and client)', () => {
      expect(renderToString(<CatalogBrowser products={products} />)).toContain('Alpha');
      act(() => root.render(<CatalogBrowser products={products} />));
      expect(cardNames()).toEqual(['Alpha', 'Bravo', 'Charlie']);
      expect(container.textContent).toContain('3 cigars shown');
    });

    it('builds the filter sidebar only from loaded products', () => {
      act(() => root.render(<CatalogBrowser products={products} />));
      const sidebar = container.querySelector('aside')!;
      expect(sidebar.textContent).toContain('Acme');
      expect(sidebar.textContent).toContain('Honduras');
      expect(sidebar.textContent).not.toContain('Nicaragua');
    });

    it('filters by toggling a brand and clears again', () => {
      act(() => root.render(<CatalogBrowser products={products} />));
      const sidebar = container.querySelector('aside')!;
      const zeta = Array.from(sidebar.querySelectorAll('button')).find((b) => b.textContent === 'Zeta');
      click(zeta);
      expect(cardNames()).toEqual(['Bravo', 'Charlie']);
      expect(zeta!.getAttribute('aria-pressed')).toBe('true');
      expect(container.textContent).toContain('2 cigars shown');
      click(button('Clear filters'));
      expect(cardNames()).toHaveLength(3);
    });

    it('sorts by price and shows an empty-results state', () => {
      act(() => root.render(<CatalogBrowser products={products} />));
      const select = container.querySelector('select')!;
      act(() => {
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
        setter.call(select, 'price-asc');
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      expect(cardNames()).toEqual(['Bravo', 'Alpha', 'Charlie']);

      const input = container.querySelector('input[type="search"]') as HTMLInputElement;
      act(() => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(input, 'zzz-nothing');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(container.querySelector('[data-testid="catalog-no-results"]')).not.toBeNull();
      expect(container.textContent).toContain('0 cigars shown');
    });

    it('opens and closes the mobile filter drawer', () => {
      act(() => root.render(<CatalogBrowser products={products} />));
      expect(container.querySelector('[role="dialog"]')).toBeNull();
      click(button('FILTERS'));
      expect(container.querySelector('[role="dialog"]')).not.toBeNull();
      click(container.querySelector('[aria-label="Close filters"]'));
      expect(container.querySelector('[role="dialog"]')).toBeNull();
    });
  });

  describe('CatalogProductCard', () => {
    it('keeps the slug link, price, availability and badges', () => {
      act(() => root.render(<CatalogProductCard product={products[0]} />));
      expect(container.querySelector('a')!.getAttribute('href')).toBe('/catalog/alpha');
      expect(container.textContent).toContain('$30.00');
      expect(container.textContent).toContain('In stock');
      expect(container.textContent).toContain('NEW');
      expect(container.querySelector('[role="img"][aria-label="No image available"]')).not.toBeNull();
    });

    it('shows call-to-confirm pricing', () => {
      act(() => root.render(<CatalogProductCard product={products[2]} />));
      expect(container.textContent).toContain('Call to confirm');
    });
  });

  describe('ProductGallery', () => {
    it('shows a placeholder with no images', () => {
      act(() => root.render(<ProductGallery images={[]} productName="Alpha" />));
      expect(container.querySelector('[aria-label="No image available"]')).not.toBeNull();
    });

    it('hides thumbnails for a single image and switches between several', () => {
      act(() => root.render(<ProductGallery images={[{ src: '/a.jpg' }]} productName="Alpha" />));
      expect(container.querySelector('ul')).toBeNull();

      act(() => root.render(<ProductGallery images={[{ src: '/a.jpg', alt: 'A' }, { src: '/b.jpg', alt: 'B' }]} productName="Alpha" />));
      const main = () => container.querySelector('[data-testid="gallery-main"]')!.getAttribute('src');
      expect(main()).toBe('/a.jpg');
      click(container.querySelector('[aria-label="Show image 2 of 2"]'));
      expect(main()).toBe('/b.jpg');
    });
  });

  describe('QuantityHold', () => {
    const value = () => container.querySelector('[data-testid="quantity-value"]')!.textContent;

    it('steps quantity within bounds', () => {
      act(() => root.render(<QuantityHold productId={UUID} productName="Alpha" requestsEnabled />));
      expect(value()).toBe('1');
      expect((container.querySelector('[aria-label="Decrease quantity"]') as HTMLButtonElement).disabled).toBe(true);
      click(container.querySelector('[aria-label="Increase quantity"]'));
      click(container.querySelector('[aria-label="Increase quantity"]'));
      expect(value()).toBe('3');
      click(container.querySelector('[aria-label="Decrease quantity"]'));
      expect(value()).toBe('2');
    });

    it('passes the chosen quantity into the existing hold form', () => {
      act(() => root.render(<QuantityHold productId={UUID} productName="Alpha" requestsEnabled />));
      click(container.querySelector('[aria-label="Increase quantity"]'));
      click(container.querySelector('[aria-label="Increase quantity"]'));
      click(button('Request hold'));
      const dialog = document.querySelector('[role="dialog"]')!;
      expect((dialog.querySelector('input[type="number"]') as HTMLInputElement).value).toBe('3');
    });

    it('disables hold requests for unavailable products and sample ids', () => {
      act(() => root.render(<QuantityHold productId={UUID} productName="Alpha" requestsEnabled unavailable />));
      expect((button('Request hold') as HTMLButtonElement).disabled).toBe(true);
      act(() => root.render(<QuantityHold productId="1" productName="Alpha" requestsEnabled />));
      expect((button('Request hold') as HTMLButtonElement).disabled).toBe(true);
    });
  });
});
