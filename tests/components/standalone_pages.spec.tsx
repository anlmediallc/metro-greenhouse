import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import type ProductUI from '../../types/product';

const getPublishedProducts = vi.fn();
vi.mock('../../lib/services/publishedContent', () => ({
  getPublishedProducts: (...args: unknown[]) => getPublishedProducts(...args),
}));

import HumidorPage from '../../app/humidor/page';
import CigarClubPage from '../../app/club/page';
import VisitPage from '../../app/visit/page';
import { PendingCard } from '../../components/pages/PageSections';

const product = (n: number, staffPick: boolean): ProductUI =>
  ({ id: `p-${n}`, slug: `product-${n}`, brand: 'Alpha', name: `Product ${n}`, availability: 'available', staffPick } as ProductUI);

const FABRICATED = [/555-0190/, /Metropolitan Avenue/, /Ridgewood/, /24 hours/i, /TRD-/, /\b60\+/, /\b300\+/, /68.72/];

async function humidorHtml() {
  return renderToString(await HumidorPage());
}

describe('standalone pages', () => {
  beforeEach(() => getPublishedProducts.mockReset());

  it('humidor shows only published staff picks', async () => {
    getPublishedProducts.mockResolvedValue({
      success: true,
      data: [product(1, true), product(2, false), ...[3, 4, 5, 6].map((n) => product(n, true))],
    });
    const html = await humidorHtml();
    expect(html).toContain('Product 1');
    expect(html).not.toContain('Product 2');
    expect(html).not.toContain('Product 6');
    expect(html).toContain('/catalog/product-1');
    expect(html).toContain('href="/visit"');
  });

  it('humidor shows empty and unavailable states', async () => {
    getPublishedProducts.mockResolvedValue({ success: true, data: [product(1, false)] });
    expect(await humidorHtml()).toContain('No staff selections are currently published.');
    getPublishedProducts.mockResolvedValue({ success: false, unavailable: true, message: 'Live content could not be loaded.' });
    expect(await humidorHtml()).toContain('Live content could not be loaded.');
  });

  it('club has no signup form and says signup is unavailable', () => {
    const html = renderToString(<CigarClubPage />);
    expect(html).toContain('SIGNUP NOT AVAILABLE');
    expect(html).not.toMatch(/<form|<input|<button|type="submit"/);
    expect(html).toContain('href="/events"');
  });

  it('visit page shows pending details and an FAQ without a form', () => {
    const html = renderToString(<VisitPage />);
    expect(html.match(/data-testid="pending-card"/g)!.length).toBeGreaterThanOrEqual(6);
    expect(html).toContain('<details');
    expect(html).toContain('21 or older');
    expect(html).not.toMatch(/<form|<input/);
  });

  it('contains no fabricated business details on any page', async () => {
    getPublishedProducts.mockResolvedValue({ success: true, data: [] });
    const pages = [await humidorHtml(), renderToString(<CigarClubPage />), renderToString(<VisitPage />)];
    for (const html of pages) for (const pattern of FABRICATED) expect(html).not.toMatch(pattern);
  });

  it('pending card renders a default note', () => {
    expect(renderToString(<PendingCard label="Hours" />)).toContain('PENDING VERIFICATION');
  });
});
