// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import Phase9APreview from '../../components/designPreview/Phase9APreview';
import Phase9ADesignPreviewPage from '../../app/design-preview/phase-9a/page';
import { metadata } from '../../app/design-preview/phase-9a/page';
import DevShowcasePage from '../../app/dev/ui-showcase/page';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Phase 9A design preview', () => {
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
  });

  it('renders the isolated design sections with explicit placeholder disclosures', () => {
    const html = renderToString(<Phase9APreview />);
    expect(html).toContain('METRO GREENHOUSE');
    expect(html).not.toContain('Prince Optimo');
    expect(html).not.toContain('cigars');
    expect(html).toContain('56-19 Metropolitan Avenue, Ridgewood, NY 11385, United States');
    expect(html).toContain('Catalog layout preview');
    expect(html).toContain('Product detail layout preview');
    expect(html).toContain('Store and product photography pending approval');
    expect(html).toContain('Hours and contact information pending confirmation.');
    expect(html).toContain('Proposed premises · pending OCM verification');
    expect(html).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    expect(html).toContain('Not connected to catalog data');
  });

  it('uses METRO GREENHOUSE branding in route metadata', () => {
    expect(metadata.title).toEqual({ absolute: 'METRO GREENHOUSE Phase 9A Design Preview' });
  });

  it('blocks the isolated preview in production', () => {
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() => Phase9ADesignPreviewPage()).toThrow('NEXT_NOT_FOUND');
      expect(() => DevShowcasePage()).toThrow('NEXT_NOT_FOUND');
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it('provides an accessible responsive navigation toggle', () => {
    act(() => root.render(<Phase9APreview />));
    const toggle = container.querySelector('button[aria-controls="phase-9a-navigation"]') as HTMLButtonElement;
    const nav = container.querySelector('#phase-9a-navigation') as HTMLElement;

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(nav.getAttribute('aria-label')).toBe('Prototype navigation');

    act(() => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Close preview navigation');
  });

  it('contains no ordering, payment, or add-to-cart controls', () => {
    const html = renderToString(<Phase9APreview />);
    expect(html).not.toMatch(/Add to cart|Checkout|Place order|Pay now/i);
    expect(html).not.toMatch(/<button[^>]*>[^<]*(?:order|purchase|payment|cart)/i);
  });
});
