// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';

vi.mock('next/navigation', () => ({ usePathname: () => '/admin/products' }));

import { BrandsTable, EventsTable, HoldsTable, ProductsTable, RsvpsTable } from '../../components/admin/AdminTables';
import { BrandForm, EventForm, ProductForm } from '../../components/admin/AdminForms';
import AdminShell from '../../components/admin/AdminShell';
import SiteContentInventory from '../../components/admin/SiteContentInventory';
import { AdminUnavailable, StatCard } from '../../components/admin/AdminUi';
import type { AdminBrand, AdminEvent, AdminHold, AdminProduct, AdminRsvp } from '../../lib/admin/types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ts = '2030-01-01T10:00:00Z';
const brands: AdminBrand[] = [
  { id: 'b1', name: 'Fixture Brand', slug: 'fixture-brand', description: 'Fixture description', logo_path: null, created_at: ts, updated_at: ts, deleted_at: null },
];
const products: AdminProduct[] = [
  { id: 'p1', slug: 'alpha', name: 'Alpha Fixture', brand_id: 'b1', brand_name: 'Fixture Brand', call_for_price: false, availability: 'available', is_new: false, staff_pick: false, limited_release: false, status: 'published', created_at: ts, updated_at: ts },
  { id: 'p2', slug: 'beta', name: 'Beta Fixture', call_for_price: true, availability: 'call', is_new: false, staff_pick: false, limited_release: false, status: 'draft', created_at: ts, updated_at: ts },
];
const events: AdminEvent[] = [
  { id: 'e1', slug: 'ev', title: 'Fixture Event', seats_reserved: 2, capacity: 10, is_full: false, status: 'draft', age_21_plus: true, featured: false, start_at: ts, created_at: ts, updated_at: ts },
];
const holds: AdminHold[] = [
  { id: 'h1', product_id: 'p1', product_name: 'Alpha Fixture', name: 'Pat Test', email: 'pat@example.test', phone: null, quantity: 2, preferred_pickup_window: 'Evening', notes: 'Fixture note', status: 'pending', requested_at: ts, expires_at: null },
  { id: 'h2', product_id: null, name: null, email: 'lee@example.test', phone: null, quantity: 1, preferred_pickup_window: null, notes: null, status: 'cancelled', requested_at: ts, expires_at: null },
];
const rsvps: AdminRsvp[] = [
  { id: 'r1', event_id: 'e1', event_title: 'Fixture Event', name: 'Sam Test', email: 'sam@example.test', phone: null, seats: 2, status: 'registered', created_at: ts },
];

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
  vi.restoreAllMocks();
});
const render = (el: React.ReactElement) => act(() => root.render(el));
const change = (el: HTMLInputElement | HTMLSelectElement, value: string) =>
  act(() => {
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
const submit = (form: HTMLFormElement) => act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });

describe('admin tables', () => {
  it('lists, searches and filters products', () => {
    render(<ProductsTable products={products} />);
    expect(container.textContent).toContain('Alpha Fixture');
    expect(container.textContent).toContain('Beta Fixture');
    change(container.querySelector('input[type=search]')!, 'alpha');
    expect(container.textContent).not.toContain('Beta Fixture');
    change(container.querySelector('input[type=search]')!, '');
    change(container.querySelector('select')!, 'draft');
    expect(container.textContent).toContain('Beta Fixture');
    expect(container.textContent).not.toContain('Alpha Fixture');
    change(container.querySelector('input[type=search]')!, 'zzz');
    expect(container.textContent).toContain('No products match');
  });

  it('shows empty states for every list', () => {
    render(<div><ProductsTable products={[]} /><BrandsTable brands={[]} /><EventsTable events={[]} /><HoldsTable holds={[]} /><RsvpsTable rsvps={[]} /></div>);
    for (const t of ['No products yet', 'No brands yet', 'No events yet', 'No hold requests yet', 'No RSVPs yet']) {
      expect(container.textContent).toContain(t);
    }
  });

  it('renders brands, events and rsvps', () => {
    render(<div><BrandsTable brands={brands} /><EventsTable events={events} /><RsvpsTable rsvps={rsvps} /></div>);
    expect(container.textContent).toContain('Fixture description');
    expect(container.textContent).toContain('2 / 10');
    expect(container.textContent).toContain('sam@example.test');
  });

  it('shows hold details with a disabled status control', () => {
    render(<HoldsTable holds={holds} />);
    const btn = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Details')!;
    act(() => btn.click());
    expect(container.textContent).toContain('Fixture note');
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    const status = container.querySelector('select[disabled]');
    expect(status).not.toBeNull();
  });

  it('filters holds by status', () => {
    render(<HoldsTable holds={holds} />);
    change(container.querySelector('select')!, 'cancelled');
    expect(container.textContent).toContain('lee@example.test');
    expect(container.textContent).not.toContain('Pat Test');
  });
});

describe('admin forms', () => {
  it('product form shows validation errors and never calls fetch', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<ProductForm brands={brands} />);
    submit(container.querySelector('form')!);
    expect(container.querySelector('#name-error')?.textContent).toMatch(/required/i);
    expect(container.querySelector('#slug-error')).not.toBeNull();
    expect(container.querySelector('#name')?.getAttribute('aria-invalid')).toBe('true');
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('valid input reports validation only, not a save', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<BrandForm />);
    change(container.querySelector('#name')!, 'Brand');
    change(container.querySelector('#slug')!, 'brand');
    submit(container.querySelector('form')!);
    expect(container.textContent).toContain('Validation passed. Nothing was saved.');
    expect(container.textContent).not.toMatch(/saved successfully|has been saved/i);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('save buttons are disabled and explain why', () => {
    render(<div><ProductForm brands={[]} /><EventForm /></div>);
    const save = [...container.querySelectorAll('button')].filter((b) => /^Save (changes|product|event)$/.test(b.textContent ?? ''));
    expect(save).toHaveLength(2);
    save.forEach((b) => expect(b.disabled).toBe(true));
    expect(container.textContent).toContain('isolated staging Supabase');
  });

  it('image upload is disabled', () => {
    render(<ProductForm product={{ ...products[0], images: [{ id: 'i1', product_id: 'p1', storage_path: 'x.jpg', alt_text: 'Alt', sort_order: 0, metadata: null, created_at: ts, updated_at: ts }] }} brands={brands} />);
    expect((container.querySelector('#image-upload') as HTMLInputElement).disabled).toBe(true);
    expect(container.textContent).toContain('Alt');
  });

  it('event form enforces publish needs start time', () => {
    render(<EventForm />);
    change(container.querySelector('#title')!, 'T');
    change(container.querySelector('#slug')!, 't');
    change(container.querySelector('#status')!, 'published');
    submit(container.querySelector('form')!);
    expect(container.querySelector('#start_at-error')?.textContent).toMatch(/start time/i);
  });
});

describe('admin shell, states and mobile layout', () => {
  it('shows nav with the active section marked', () => {
    render(<AdminShell><p>child</p></AdminShell>);
    const active = container.querySelector('a[aria-current="page"]');
    expect(active?.textContent).toBe('Products');
    expect(container.querySelectorAll('nav a').length).toBe(7);
  });

  it('stacks on mobile and scrolls nav and tables horizontally', () => {
    render(<AdminShell><ProductsTable products={products} /></AdminShell>);
    const shell = container.firstElementChild!;
    expect(shell.className).toContain('flex-col');
    expect(shell.className).toContain('lg:flex-row');
    expect(container.querySelector('nav')!.className).toContain('overflow-x-auto');
    expect(container.querySelector('table')!.parentElement!.className).toContain('overflow-x-auto');
  });

  it('shows an unavailable state and a dash instead of fake counts', () => {
    render(<div><AdminUnavailable message="Not connected" /><StatCard label="Products" value={null} href="/admin/products" /></div>);
    expect(container.querySelector('[role=status]')?.textContent).toContain('Not connected');
    expect(container.querySelector('[aria-label=Unavailable]')).not.toBeNull();
  });

  it('site content items have disabled edit controls', () => {
    render(<SiteContentInventory />);
    const edits = [...container.querySelectorAll('button')];
    expect(edits.length).toBeGreaterThan(5);
    edits.forEach((b) => expect(b.disabled).toBe(true));
  });

  it('admin console CSS-free pages use no fixture data in production code', () => {
    const src = readFileSync(path.resolve(__dirname, '../../lib/admin/source.ts'), 'utf8');
    expect(src).not.toMatch(/Fixture|example\.test/);
  });
});
