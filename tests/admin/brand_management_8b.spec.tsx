// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'node:fs';
import path from 'node:path';
import { filterBrands, brandSlugConflict, DEFAULT_BRAND_FILTERS } from '../../lib/admin/brandList';
import { paginate } from '../../lib/admin/productList';
import { BrandsTable } from '../../components/admin/AdminTables';
import { BrandForm } from '../../components/admin/AdminForms';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/admin/brands' }));
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mk(i: number, over: Record<string, unknown> = {}) {
  return {
    id: `b-${i}`, name: `Brand ${i}`, slug: `brand-${i}`, description: null, logo_path: null,
    created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-02T00:00:00Z', deleted_at: null, ...over,
  } as never;
}

let root: ReturnType<typeof createRoot> | null = null;
let host: HTMLElement | null = null;
function mount(el: React.ReactElement) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
  return host;
}
function submit(el: HTMLElement) {
  act(() => {
    el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

describe('brandList helpers', () => {
  const list = [mk(1, { description: 'Rich', logo_path: 'l.png' }), mk(2, { name: 'Zeta House' }), mk(3)];
  it('searches and filters', () => {
    expect(filterBrands(list, { ...DEFAULT_BRAND_FILTERS, q: 'zeta' })).toHaveLength(1);
    expect(filterBrands(list, { ...DEFAULT_BRAND_FILTERS, description: 'with' })).toHaveLength(1);
    expect(filterBrands(list, { ...DEFAULT_BRAND_FILTERS, logo: 'without' })).toHaveLength(2);
  });
  it('detects duplicate slugs, ignoring the current brand', () => {
    expect(brandSlugConflict('Brand-1', list)).toBeTruthy();
    expect(brandSlugConflict('brand-1', list, 'b-1')).toBeUndefined();
    expect(brandSlugConflict('', list)).toBeUndefined();
  });
});

describe('BrandsTable', () => {
  it('renders rows, edit links and pagination', () => {
    const el = mount(<BrandsTable brands={Array.from({ length: 12 }, (_, i) => mk(i))} />);
    expect(el.querySelectorAll('a[href="/admin/brands/b-0"]').length).toBe(1);
    expect(el.textContent).toContain('Page 1 of 2');
    expect(paginate(Array.from({ length: 12 }), 2, 10).items).toHaveLength(2);
    const next = Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Next')!;
    act(() => next.click());
    expect(el.textContent).toContain('Page 2 of 2');
    expect(el.querySelector('a[href="/admin/brands/b-11"]')).not.toBeNull();
  });
  it('shows an empty state with an add link', () => {
    const el = mount(<BrandsTable brands={[]} />);
    expect(el.textContent).toContain('No brands yet.');
    expect(Array.from(el.querySelectorAll('a')).some((a) => /^\/admin\/brands\/new\/?$/.test(a.getAttribute('href') ?? ''))).toBe(true);
  });
  it('searches by name and reports no matches', () => {
    const el = mount(<BrandsTable brands={[mk(1, { name: 'Zeta House' }), mk(2)]} />);
    const input = el.querySelector('input') as HTMLInputElement;
    const type = (v: string) =>
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    type('zeta');
    expect(el.textContent).toContain('Zeta House');
    expect(el.textContent).not.toContain('Brand 2');
    type('nothing-here');
    expect(el.textContent).toContain('No brands match your search.');
  });
});

describe('BrandForm', () => {
  it('requires name and slug, and keeps save disabled', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const el = mount(<BrandForm />);
    const save = Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Save brand') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    submit(el);
    expect(el.textContent).toContain('Name is required');
    expect(save.disabled).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it('flags duplicate slugs and offers Cancel', () => {
    const el = mount(<BrandForm brand={mk(9, { slug: 'brand-1', name: 'Dup' })} existingBrands={[mk(1)]} />);
    submit(el);
    expect(el.textContent).toContain('Another brand already uses this slug.');
    const cancel = Array.from(el.querySelectorAll('a')).find((a) => a.textContent === 'Cancel');
    expect(cancel?.getAttribute('href')).toMatch(/^\/admin\/brands\/?$/);
    const save = Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Save changes') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
  });
  it('accepts a unique slug', () => {
    const el = mount(<BrandForm brand={mk(9, { slug: 'unique-one', name: 'Unique' })} existingBrands={[mk(1)]} />);
    submit(el);
    expect(el.textContent).not.toContain('already uses');
  });
});

describe('write safety and access', () => {
  const root = path.resolve(__dirname, '../..');
  const pages = ['app/admin/brands/page.tsx', 'app/admin/brands/new/page.tsx', 'app/admin/brands/[id]/page.tsx'];
  it('writes remain disabled', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
  });
  it('brand code has no mutations, fetch or service role', () => {
    for (const f of [...pages, 'lib/admin/brandList.ts', 'components/admin/AdminForms.tsx', 'components/admin/AdminTables.tsx']) {
      expect(fs.readFileSync(path.join(root, f), 'utf8'), f).not.toMatch(/\.(insert|update|delete|upsert)\(|SERVICE_ROLE|fetch\(/);
    }
  });
  it('brand pages guard before reading', () => {
    for (const f of pages) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      expect(src.indexOf('await guardAdminPage()')).toBeGreaterThan(-1);
      expect(src.indexOf('await guardAdminPage()')).toBeLessThan(src.indexOf('getAdminSource()'));
    }
  });
});
