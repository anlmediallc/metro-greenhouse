// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'node:fs';
import path from 'node:path';
import { filterProducts, paginate, slugify, slugConflict, DEFAULT_PRODUCT_FILTERS, PRODUCT_PAGE_SIZE } from '../../lib/admin/productList';
import { ProductsTable } from '../../components/admin/AdminTables';
import { ProductForm } from '../../components/admin/AdminForms';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/admin/products' }));
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mk(i: number, over: Record<string, unknown> = {}) {
  return {
    id: `id-${i}`, slug: `cigar-${i}`, brand_id: null, name: `Cigar ${i}`, short_description: null, description: null,
    origin: null, strength: null, size: null, price_cents: null, call_for_price: false, availability: 'available',
    is_new: false, staff_pick: false, limited_release: false, status: 'published', metadata: {},
    created_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-02T00:00:00Z', deleted_at: null, brand_name: null, images: [],
    ...over,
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
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

describe('productList helpers', () => {
  const list = [
    mk(1, { brand_name: 'Alpha', brand_id: 'a', strength: 'full' }),
    mk(2, { brand_name: 'Beta', brand_id: 'b', strength: 'mild', availability: 'limited' }),
    mk(3),
  ];
  it('searches by name and brand', () => {
    expect(filterProducts(list, { ...DEFAULT_PRODUCT_FILTERS, q: 'alpha' })).toHaveLength(1);
    expect(filterProducts(list, { ...DEFAULT_PRODUCT_FILTERS, q: 'beta' })).toHaveLength(1);
  });
  it('filters by strength and availability', () => {
    expect(filterProducts(list, { ...DEFAULT_PRODUCT_FILTERS, strength: 'mild' })).toHaveLength(1);
    expect(filterProducts(list, { ...DEFAULT_PRODUCT_FILTERS, availability: 'limited' })).toHaveLength(1);
  });
  it('clamps pagination', () => {
    const many = Array.from({ length: 25 }, (_, i) => mk(i));
    const p = paginate(many, 99, PRODUCT_PAGE_SIZE);
    expect(p.pageCount).toBe(3);
    expect(p.page).toBe(3);
    expect(p.items).toHaveLength(5);
    expect(paginate([], 1, 10).total).toBe(0);
  });
  it('slugifies and detects conflicts', () => {
    expect(slugify('  Cohiba  Siglo VI! ')).toBe('cohiba-siglo-vi');
    expect(slugConflict('cigar-1', list as never)).toBeTruthy();
    expect(slugConflict('cigar-1', list as never, 'id-1')).toBeUndefined();
  });
});

describe('ProductsTable', () => {
  it('renders rows with edit links and pagination', () => {
    const many = Array.from({ length: 12 }, (_, i) => mk(i));
    const el = mount(<ProductsTable products={many} />);
    expect(el.querySelectorAll('a[href="/admin/products/id-0"]').length).toBeGreaterThan(0);
    expect(el.textContent).toContain('Page 1 of 2');
  });
  it('shows an empty state for no products', () => {
    const el = mount(<ProductsTable products={[]} />);
    expect(el.textContent).toContain('Add the first product');
  });
  it('filters by search text', () => {
    const el = mount(<ProductsTable products={[mk(1, { name: 'Zeta Reserve' }), mk(2)]} />);
    const input = el.querySelector('input[type="search"], input') as HTMLInputElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(input, 'zeta');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(el.textContent).toContain('Zeta Reserve');
    expect(el.textContent).not.toContain('Cigar 2');
  });
});

describe('ProductForm', () => {
  it('keeps save disabled and shows validation errors', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const el = mount(<ProductForm brands={[]} />);
    const save = Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Save product') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    const form = el.querySelector('form')!;
    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(el.querySelectorAll('[role="alert"], .text-red-400, [id$="-error"]').length).toBeGreaterThan(0);
    expect(save.disabled).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it('flags slug conflicts and offers Cancel', () => {
    const el = mount(<ProductForm brands={[]} existingProducts={[mk(1)]} product={mk(9, { slug: 'cigar-1', name: 'Dup' })} />);
    act(() => {
      el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(el.textContent).toContain('Another product already uses this slug.');
    const cancel = Array.from(el.querySelectorAll('a')).find((a) => a.textContent === 'Cancel');
    expect(cancel?.getAttribute('href')).toContain('/admin/products');
  });
  it('renders image previews without network fetch', () => {
    const images = [{ id: 'i1', product_id: 'id-1', storage_path: 'p/a.jpg', alt_text: 'Box', sort_order: 0, metadata: {}, created_at: '', updated_at: '' }];
    const el = mount(<ProductForm brands={[]} product={mk(1, { images })} />);
    expect(el.textContent).toContain('p/a.jpg');
    expect(el.querySelector('img')).toBeNull();
  });
});

describe('write safety', () => {
  it('writes remain disabled', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
  });
  it('product pages and components have no mutations or service role', () => {
    const root = path.resolve(__dirname, '../..');
    const files = [
      'lib/admin/productList.ts',
      'components/admin/AdminForms.tsx',
      'components/admin/AdminTables.tsx',
      'app/admin/products/page.tsx',
      'app/admin/products/new/page.tsx',
      'app/admin/products/[id]/page.tsx',
    ];
    for (const f of files) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      expect(src, f).not.toMatch(/\.(insert|update|delete|upsert)\(|SERVICE_ROLE|fetch\(/);
    }
  });
  it('product pages guard before reading', () => {
    const root = path.resolve(__dirname, '../..');
    for (const f of ['app/admin/products/page.tsx', 'app/admin/products/new/page.tsx', 'app/admin/products/[id]/page.tsx']) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      expect(src.indexOf('await guardAdminPage()')).toBeGreaterThan(-1);
      expect(src.indexOf('await guardAdminPage()')).toBeLessThan(src.indexOf('getAdminSource()'));
    }
  });
});
