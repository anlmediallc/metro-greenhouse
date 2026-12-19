// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'node:fs';
import path from 'node:path';
import { filterEvents, eventWhen, eventSlugConflict, isValidDateTime, DEFAULT_EVENT_FILTERS } from '../../lib/admin/eventList';
import { EventsTable } from '../../components/admin/AdminTables';
import { EventForm } from '../../components/admin/AdminForms';
import { ADMIN_WRITES_ENABLED } from '../../lib/admin/actions';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/admin/events' }));
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = new Date('2026-06-01T12:00:00Z');

function mk(i: number, over: Record<string, unknown> = {}) {
  return {
    id: `e-${i}`, slug: `event-${i}`, title: `Event ${i}`, short_description: null, description: null, image_path: null,
    image_alt: null, start_at: '2026-09-01T18:00:00Z', end_at: null, location: null, capacity: null, seats_reserved: 0,
    is_full: false, status: 'published', age_21_plus: true, featured: false, metadata: {},
    created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z', deleted_at: null, ...over,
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
function setValue(input: HTMLInputElement | HTMLSelectElement, v: string) {
  const proto = input instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(input, v);
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  });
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

describe('eventList helpers', () => {
  const list = [
    mk(1, { start_at: '2026-01-10T18:00:00Z' }),
    mk(2, { title: 'Humidor Night', location: 'Main Lounge', status: 'draft' }),
    mk(3, { start_at: null }),
  ];
  it('classifies dates', () => {
    expect(eventWhen(list[0], NOW)).toBe('past');
    expect(eventWhen(list[1], NOW)).toBe('upcoming');
    expect(eventWhen(list[2], NOW)).toBe('undated');
  });
  it('filters by search, status and date', () => {
    expect(filterEvents(list, { ...DEFAULT_EVENT_FILTERS, q: 'lounge' }, NOW)).toHaveLength(1);
    expect(filterEvents(list, { ...DEFAULT_EVENT_FILTERS, status: 'draft' }, NOW)).toHaveLength(1);
    expect(filterEvents(list, { ...DEFAULT_EVENT_FILTERS, when: 'past' }, NOW)).toHaveLength(1);
    expect(filterEvents(list, { ...DEFAULT_EVENT_FILTERS, when: 'undated' }, NOW)).toHaveLength(1);
  });
  it('detects duplicate slugs and invalid dates', () => {
    expect(eventSlugConflict('EVENT-1', list)).toBeTruthy();
    expect(eventSlugConflict('event-1', list, 'e-1')).toBeUndefined();
    expect(isValidDateTime('')).toBe(true);
    expect(isValidDateTime('not-a-date')).toBe(false);
  });
});

describe('EventsTable', () => {
  it('renders rows with location, RSVP counts and edit links', () => {
    const el = mount(<EventsTable now={NOW} events={[mk(1, { location: 'Lounge', capacity: 10, seats_reserved: 10, is_full: true })]} />);
    expect(el.textContent).toContain('Lounge');
    expect(el.textContent).toContain('10 / 10');
    expect(el.textContent).toContain('Full');
    expect(el.querySelector('a[href="/admin/events/e-1"]')).not.toBeNull();
  });
  it('paginates', () => {
    const el = mount(<EventsTable now={NOW} events={Array.from({ length: 12 }, (_, i) => mk(i))} />);
    expect(el.textContent).toContain('Page 1 of 2');
    act(() => (Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Next') as HTMLButtonElement).click());
    expect(el.textContent).toContain('Page 2 of 2');
  });
  it('shows an empty state with an add link', () => {
    const el = mount(<EventsTable events={[]} />);
    expect(el.textContent).toContain('No events yet');
    expect(Array.from(el.querySelectorAll('a')).some((a) => /^\/admin\/events\/new\/?$/.test(a.getAttribute('href') ?? ''))).toBe(true);
  });
  it('searches and filters by date', () => {
    const el = mount(<EventsTable now={NOW} events={[mk(1, { title: 'Past Gala', start_at: '2026-01-01T10:00:00Z' }), mk(2, { title: 'Future Tasting' })]} />);
    setValue(el.querySelector('input') as HTMLInputElement, 'gala');
    expect(el.textContent).toContain('Past Gala');
    expect(el.textContent).not.toContain('Future Tasting');
    setValue(el.querySelector('input') as HTMLInputElement, '');
    setValue(el.querySelector('select[aria-label="Filter events by date"]') as HTMLSelectElement, 'upcoming');
    expect(el.textContent).toContain('Future Tasting');
    expect(el.textContent).not.toContain('Past Gala');
    setValue(el.querySelector('input') as HTMLInputElement, 'zzz');
    expect(el.textContent).toContain('No events match your search.');
  });
});

describe('EventForm', () => {
  const save = (el: HTMLElement, label: string) => Array.from(el.querySelectorAll('button')).find((b) => b.textContent === label) as HTMLButtonElement;
  it('validates required fields and keeps save disabled without fetching', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const el = mount(<EventForm />);
    submit(el);
    expect(el.textContent).toContain('Title is required');
    expect(save(el, 'Save event').disabled).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it('rejects an end before the start', () => {
    const el = mount(<EventForm />);
    setValue(el.querySelector('#title') as HTMLInputElement, 'T');
    setValue(el.querySelector('#slug') as HTMLInputElement, 't');
    setValue(el.querySelector('#start_at') as HTMLInputElement, '2026-09-02T10:00');
    setValue(el.querySelector('#end_at') as HTMLInputElement, '2026-09-01T10:00');
    submit(el);
    expect(el.querySelector('#end_at-error')?.textContent).toMatch(/before start/i);
  });
  it('flags duplicate slugs, shows RSVP info and Cancel on edit', () => {
    const ev = mk(9, { slug: 'event-1', capacity: 20, seats_reserved: 8 });
    const el = mount(<EventForm event={ev} existingEvents={[mk(1)]} />);
    expect(el.querySelector('[data-testid="rsvp-info"]')?.textContent).toContain('Seats reserved: 8 of 20');
    submit(el);
    expect(el.textContent).toContain('Another event already uses this slug.');
    expect(save(el, 'Save changes').disabled).toBe(true);
    const cancel = Array.from(el.querySelectorAll('a')).find((a) => a.textContent === 'Cancel');
    expect(cancel?.getAttribute('href')).toMatch(/^\/admin\/events\/?$/);
  });
  it('rejects capacity below reserved seats', () => {
    const el = mount(<EventForm event={mk(9, { capacity: 20, seats_reserved: 8 })} />);
    setValue(el.querySelector('#capacity') as HTMLInputElement, '5');
    submit(el);
    expect(el.querySelector('#capacity-error')?.textContent).toContain('8 seats');
  });
});

describe('write safety and access', () => {
  const root = path.resolve(__dirname, '../..');
  const pages = ['app/admin/events/page.tsx', 'app/admin/events/new/page.tsx', 'app/admin/events/[id]/page.tsx'];
  it('writes remain disabled', () => {
    expect(ADMIN_WRITES_ENABLED).toBe(false);
  });
  it('event code has no mutations, fetch or service role', () => {
    for (const f of [...pages, 'lib/admin/eventList.ts', 'components/admin/AdminForms.tsx', 'components/admin/AdminTables.tsx']) {
      expect(fs.readFileSync(path.join(root, f), 'utf8'), f).not.toMatch(/\.(insert|update|delete|upsert)\(|SERVICE_ROLE|fetch\(/);
    }
  });
  it('event pages guard before reading', () => {
    for (const f of pages) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      expect(src.indexOf('await guardAdminPage()')).toBeGreaterThan(-1);
      expect(src.indexOf('await guardAdminPage()')).toBeLessThan(src.indexOf('getAdminSource()'));
    }
  });
});
