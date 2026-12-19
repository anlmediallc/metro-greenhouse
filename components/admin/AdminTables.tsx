'use client';
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import type { AdminBrand, AdminEvent, AdminHold, AdminProduct, AdminRsvp } from '../../lib/admin/types';
import { DEFAULT_PRODUCT_FILTERS, NO_BRAND, NO_STRENGTH, brandOptions, filterProducts, paginate, type ProductFilters } from '../../lib/admin/productList';
import { BRAND_PAGE_SIZE, DEFAULT_BRAND_FILTERS, filterBrands, type BrandFilters } from '../../lib/admin/brandList';
import { DEFAULT_EVENT_FILTERS, EVENT_PAGE_SIZE, filterEvents, type EventFilters } from '../../lib/admin/eventList';
import { formatBusinessDateTime } from '../../lib/admin/timezone';
import { AdminEmpty, StatusPill, formatDateTime } from './AdminUi';

const inputCls =
  'rounded border border-[var(--color-border)] bg-[var(--color-charcoal)] px-3 py-2 text-sm text-[var(--color-ivory)]';

function Toolbar({
  searchLabel,
  query,
  onQuery,
  children,
}: {
  searchLabel: string;
  query: string;
  onQuery: (v: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      <label className="flex-1 min-w-[12rem]">
        <span className="sr-only">{searchLabel}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={searchLabel}
          className={`${inputCls} w-full`}
        />
      </label>
      {children}
    </div>
  );
}

function StatusFilter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} aria-label={label}>
        <option value="all">All statuses</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o.replace('_', ' ')}
          </option>
        ))}
      </select>
    </label>
  );
}

function Table({ caption, headers, children }: { caption: string; headers: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded border border-[var(--color-border)]">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-[var(--color-charcoal)] text-xs uppercase tracking-widest text-[var(--color-muted)]">
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col" className="px-3 py-3 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-ivory)]">{children}</tbody>
      </table>
    </div>
  );
}

const includes = (hay: Array<string | null | undefined>, q: string) =>
  !q || hay.some((h) => (h ?? '').toLowerCase().includes(q.toLowerCase()));

const FILTER_SELECT = `${inputCls} w-full sm:w-auto`;

function FilterSelect({ label, value, onChange, allLabel, children }: { label: string; value: string; onChange: (v: string) => void; allLabel: string; children: ReactNode }) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FILTER_SELECT} aria-label={label}>
        <option value="all">{allLabel}</option>
        {children}
      </select>
    </label>
  );
}

export function ProductsTable({ products }: { products: AdminProduct[] }) {
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_PRODUCT_FILTERS);
  const [page, setPage] = useState(1);
  const setFilter = (key: keyof ProductFilters) => (value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const brands = useMemo(() => brandOptions(products), [products]);
  const filtered = useMemo(() => filterProducts(products, filters), [products, filters]);
  const view = paginate(filtered, page);
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_PRODUCT_FILTERS);

  return (
    <>
      <Toolbar searchLabel="Search products" query={filters.q} onQuery={setFilter('q')}>
        <FilterSelect label="Filter products by status" value={filters.status} onChange={setFilter('status')} allLabel="All statuses">
          {['draft', 'published', 'archived'].map((o) => <option key={o} value={o}>{o}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter products by brand" value={filters.brand} onChange={setFilter('brand')} allLabel="All brands">
          <option value={NO_BRAND}>No brand</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter products by availability" value={filters.availability} onChange={setFilter('availability')} allLabel="All availability">
          {['available', 'limited', 'call', 'unavailable'].map((o) => <option key={o} value={o}>{o}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter products by strength" value={filters.strength} onChange={setFilter('strength')} allLabel="All strengths">
          <option value={NO_STRENGTH}>Not set</option>
          {['mild', 'medium', 'medium-full', 'full'].map((o) => <option key={o} value={o}>{o}</option>)}
        </FilterSelect>
        {isFiltered ? (
          <button type="button" onClick={() => { setFilters(DEFAULT_PRODUCT_FILTERS); setPage(1); }} className="text-sm text-[var(--color-brass)] underline">
            Clear filters
          </button>
        ) : null}
      </Toolbar>
      {products.length === 0 ? (
        <AdminEmpty>
          <p>No products yet.</p>
          <Link href="/admin/products/new" className="mt-3 inline-block text-[var(--color-brass)] underline">Add the first product</Link>
        </AdminEmpty>
      ) : filtered.length === 0 ? (
        <AdminEmpty>No products match your search.</AdminEmpty>
      ) : (
        <>
          <p className="mb-2 text-xs text-[var(--color-muted)]" aria-live="polite">
            Showing {view.from}–{view.to} of {view.total} {view.total === 1 ? 'product' : 'products'}
          </p>
          <div className="overflow-x-auto rounded border border-[var(--color-border)]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Products</caption>
              <thead className="bg-[var(--color-charcoal)] text-xs uppercase tracking-widest text-[var(--color-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-3 font-normal">Name</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal md:table-cell">Brand</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal lg:table-cell">Strength</th>
                  <th scope="col" className="px-3 py-3 font-normal">Status</th>
                  <th scope="col" className="px-3 py-3 font-normal">Availability</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal lg:table-cell">Updated</th>
                  <th scope="col" className="px-3 py-3 font-normal"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-ivory)]">
                {view.items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-3">
                      <span className="block font-medium">{p.name}</span>
                      <span className="block text-xs text-[var(--color-muted)] md:hidden">{p.brand_name ?? 'No brand'}</span>
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell">{p.brand_name ?? '—'}</td>
                    <td className="hidden px-3 py-3 capitalize lg:table-cell">{p.strength ?? '—'}</td>
                    <td className="px-3 py-3"><StatusPill value={p.status} /></td>
                    <td className="px-3 py-3"><StatusPill value={p.availability} /></td>
                    <td className="hidden px-3 py-3 lg:table-cell">{formatDateTime(p.updated_at)}</td>
                    <td className="px-3 py-3 text-right"><Link className="text-[var(--color-brass)] underline" href={`/admin/products/${p.id}`}>Edit<span className="sr-only"> {p.name}</span></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {view.pageCount > 1 ? (
            <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Product pages">
              <button type="button" onClick={() => setPage(view.page - 1)} disabled={view.page <= 1} className="rounded border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-ivory)] disabled:cursor-not-allowed disabled:opacity-40">
                Previous
              </button>
              <span className="text-sm text-[var(--color-muted)]">Page {view.page} of {view.pageCount}</span>
              <button type="button" onClick={() => setPage(view.page + 1)} disabled={view.page >= view.pageCount} className="rounded border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-ivory)] disabled:cursor-not-allowed disabled:opacity-40">
                Next
              </button>
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}
export function BrandsTable({ brands }: { brands: AdminBrand[] }) {
  const [filters, setFilters] = useState<BrandFilters>(DEFAULT_BRAND_FILTERS);
  const [page, setPage] = useState(1);
  const setFilter = (key: keyof BrandFilters) => (value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const filtered = useMemo(() => filterBrands(brands, filters), [brands, filters]);
  const view = paginate(filtered, page, BRAND_PAGE_SIZE);
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_BRAND_FILTERS);

  return (
    <>
      <Toolbar searchLabel="Search brands" query={filters.q} onQuery={setFilter('q')}>
        <FilterSelect label="Filter brands by description" value={filters.description} onChange={setFilter('description')} allLabel="Any description">
          <option value="with">Has description</option>
          <option value="without">No description</option>
        </FilterSelect>
        <FilterSelect label="Filter brands by logo" value={filters.logo} onChange={setFilter('logo')} allLabel="Any logo">
          <option value="with">Has logo</option>
          <option value="without">No logo</option>
        </FilterSelect>
        {isFiltered ? (
          <button type="button" onClick={() => { setFilters(DEFAULT_BRAND_FILTERS); setPage(1); }} className="text-sm text-[var(--color-brass)] underline">
            Clear filters
          </button>
        ) : null}
      </Toolbar>
      {brands.length === 0 ? (
        <AdminEmpty>
          <p>No brands yet.</p>
          <Link href="/admin/brands/new/" className="mt-3 inline-block text-[var(--color-brass)] underline">Add the first brand</Link>
        </AdminEmpty>
      ) : filtered.length === 0 ? (
        <AdminEmpty>No brands match your search.</AdminEmpty>
      ) : (
        <>
          <p className="mb-2 text-xs text-[var(--color-muted)]" aria-live="polite">
            Showing {view.from}–{view.to} of {view.total} {view.total === 1 ? 'brand' : 'brands'}
          </p>
          <div className="overflow-x-auto rounded border border-[var(--color-border)]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Brands</caption>
              <thead className="bg-[var(--color-charcoal)] text-xs uppercase tracking-widest text-[var(--color-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-3 font-normal">Name</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal sm:table-cell">Slug</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal md:table-cell">Description</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal lg:table-cell">Logo</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal lg:table-cell">Updated</th>
                  <th scope="col" className="px-3 py-3 font-normal"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-ivory)]">
                {view.items.map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-3">
                      <span className="block font-medium">{b.name}</span>
                      <span className="block text-xs text-[var(--color-muted)] sm:hidden">{b.slug}</span>
                    </td>
                    <td className="hidden px-3 py-3 sm:table-cell">{b.slug}</td>
                    <td className="hidden max-w-xs truncate px-3 py-3 md:table-cell">{b.description || '—'}</td>
                    <td className="hidden px-3 py-3 lg:table-cell">{b.logo_path ? 'Set' : '—'}</td>
                    <td className="hidden px-3 py-3 lg:table-cell">{formatDateTime(b.updated_at)}</td>
                    <td className="px-3 py-3 text-right"><Link className="text-[var(--color-brass)] underline" href={`/admin/brands/${b.id}`}>Edit<span className="sr-only"> {b.name}</span></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {view.pageCount > 1 ? (
            <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Brand pages">
              <button type="button" onClick={() => setPage(view.page - 1)} disabled={view.page <= 1} className="rounded border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-ivory)] disabled:cursor-not-allowed disabled:opacity-40">
                Previous
              </button>
              <span className="text-sm text-[var(--color-muted)]">Page {view.page} of {view.pageCount}</span>
              <button type="button" onClick={() => setPage(view.page + 1)} disabled={view.page >= view.pageCount} className="rounded border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-ivory)] disabled:cursor-not-allowed disabled:opacity-40">
                Next
              </button>
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}
export function EventsTable({ events, now }: { events: AdminEvent[]; now?: Date }) {
  const [filters, setFilters] = useState<EventFilters>(DEFAULT_EVENT_FILTERS);
  const [page, setPage] = useState(1);
  const setFilter = (key: keyof EventFilters) => (value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const filtered = useMemo(() => filterEvents(events, filters, now ?? new Date()), [events, filters, now]);
  const view = paginate(filtered, page, EVENT_PAGE_SIZE);
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_EVENT_FILTERS);

  return (
    <>
      <Toolbar searchLabel="Search events" query={filters.q} onQuery={setFilter('q')}>
        <FilterSelect label="Filter events by status" value={filters.status} onChange={setFilter('status')} allLabel="All statuses">
          {['draft', 'published', 'cancelled'].map((o) => <option key={o} value={o}>{o}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter events by date" value={filters.when} onChange={setFilter('when')} allLabel="Any date">
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
          <option value="undated">No date set</option>
        </FilterSelect>
        {isFiltered ? (
          <button type="button" onClick={() => { setFilters(DEFAULT_EVENT_FILTERS); setPage(1); }} className="text-sm text-[var(--color-brass)] underline">
            Clear filters
          </button>
        ) : null}
      </Toolbar>
      {events.length === 0 ? (
        <AdminEmpty>
          <p>No events yet.</p>
          <Link href="/admin/events/new/" className="mt-3 inline-block text-[var(--color-brass)] underline">Add the first event</Link>
        </AdminEmpty>
      ) : filtered.length === 0 ? (
        <AdminEmpty>No events match your search.</AdminEmpty>
      ) : (
        <>
          <p className="mb-2 text-xs text-[var(--color-muted)]" aria-live="polite">
            Showing {view.from}–{view.to} of {view.total} {view.total === 1 ? 'event' : 'events'}
          </p>
          <div className="overflow-x-auto rounded border border-[var(--color-border)]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Events</caption>
              <thead className="bg-[var(--color-charcoal)] text-xs uppercase tracking-widest text-[var(--color-muted)]">
                <tr>
                  <th scope="col" className="px-3 py-3 font-normal">Title</th>
                  <th scope="col" className="px-3 py-3 font-normal">Starts</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal md:table-cell">Location</th>
                  <th scope="col" className="px-3 py-3 font-normal">Status</th>
                  <th scope="col" className="hidden px-3 py-3 font-normal sm:table-cell">RSVPs</th>
                  <th scope="col" className="px-3 py-3 font-normal"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-ivory)]">
                {view.items.map((e) => (
                  <tr key={e.id}>
                    <td className="px-3 py-3">
                      <span className="block font-medium">{e.title}</span>
                      <span className="block text-xs text-[var(--color-muted)] md:hidden">{e.location ?? 'No location'}</span>
                    </td>
                    <td className="px-3 py-3">{formatBusinessDateTime(e.start_at)}</td>
                    <td className="hidden px-3 py-3 md:table-cell">{e.location ?? '—'}</td>
                    <td className="px-3 py-3"><StatusPill value={e.status} /></td>
                    <td className="hidden px-3 py-3 sm:table-cell">
                      {e.capacity != null ? `${e.seats_reserved} / ${e.capacity}` : e.seats_reserved}
                      {e.is_full ? <span className="ml-2 text-xs text-[var(--color-brass)]">Full</span> : null}
                    </td>
                    <td className="px-3 py-3 text-right"><Link className="text-[var(--color-brass)] underline" href={`/admin/events/${e.id}`}>Edit<span className="sr-only"> {e.title}</span></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {view.pageCount > 1 ? (
            <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Event pages">
              <button type="button" onClick={() => setPage(view.page - 1)} disabled={view.page <= 1} className="rounded border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-ivory)] disabled:cursor-not-allowed disabled:opacity-40">
                Previous
              </button>
              <span className="text-sm text-[var(--color-muted)]">Page {view.page} of {view.pageCount}</span>
              <button type="button" onClick={() => setPage(view.page + 1)} disabled={view.page >= view.pageCount} className="rounded border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-ivory)] disabled:cursor-not-allowed disabled:opacity-40">
                Next
              </button>
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}
export function HoldsTable({ holds }: { holds: AdminHold[] }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(
    () => holds.filter((h) => (status === 'all' || h.status === status) && includes([h.name, h.email, h.product_name], q)),
    [holds, q, status],
  );
  return (
    <>
      <Toolbar searchLabel="Search hold requests" query={q} onQuery={setQ}>
        <StatusFilter label="Filter holds by status" value={status} onChange={setStatus} options={['pending', 'confirmed', 'ready', 'picked_up', 'cancelled', 'expired']} />
      </Toolbar>
      {holds.length === 0 ? (
        <AdminEmpty>No hold requests yet.</AdminEmpty>
      ) : rows.length === 0 ? (
        <AdminEmpty>No hold requests match your search.</AdminEmpty>
      ) : (
        <Table caption="Hold requests" headers={['Customer', 'Product', 'Qty', 'Status', 'Requested', '']}>
          {rows.flatMap((h) => {
            const open = openId === h.id;
            const detailId = `hold-detail-${h.id}`;
            return [
              <tr key={h.id}>
                <td className="px-3 py-3">{h.name ?? h.email}</td>
                <td className="px-3 py-3">{h.product_name ?? '—'}</td>
                <td className="px-3 py-3">{h.quantity}</td>
                <td className="px-3 py-3"><StatusPill value={h.status} /></td>
                <td className="px-3 py-3">{formatDateTime(h.requested_at)}</td>
                <td className="px-3 py-3">
                  <button type="button" aria-expanded={open} aria-controls={detailId} onClick={() => setOpenId(open ? null : h.id)} className="text-[var(--color-brass)] underline">
                    {open ? 'Hide' : 'Details'}
                  </button>
                </td>
              </tr>,
              open ? (
                <tr key={`${h.id}-d`}>
                  <td colSpan={6} id={detailId} className="bg-[var(--color-charcoal)] px-3 py-3 text-[var(--color-muted)]">
                    <dl className="grid gap-1 sm:grid-cols-2">
                      <div><dt className="inline">Email: </dt><dd className="inline text-[var(--color-ivory)]">{h.email}</dd></div>
                      <div><dt className="inline">Phone: </dt><dd className="inline text-[var(--color-ivory)]">{h.phone ?? '—'}</dd></div>
                      <div><dt className="inline">Pickup window: </dt><dd className="inline text-[var(--color-ivory)]">{h.preferred_pickup_window ?? '—'}</dd></div>
                      <div><dt className="inline">Expires: </dt><dd className="inline text-[var(--color-ivory)]">{formatDateTime(h.expires_at)}</dd></div>
                      <div className="sm:col-span-2"><dt className="inline">Notes: </dt><dd className="inline text-[var(--color-ivory)]">{h.notes ?? '—'}</dd></div>
                    </dl>
                    <label className="mt-3 block text-xs uppercase tracking-widest">
                      Status
                      <select disabled value={h.status} aria-describedby="status-disabled-note" className={`${inputCls} ml-2 cursor-not-allowed opacity-60`}>
                        <option value={h.status}>{h.status.replace('_', ' ')}</option>
                      </select>
                    </label>
                    <p id="status-disabled-note" className="mt-1 text-xs">Status changes are disabled until a staging backend is approved.</p>
                  </td>
                </tr>
              ) : null,
            ];
          })}
        </Table>
      )}
    </>
  );
}

export function RsvpsTable({ rsvps }: { rsvps: AdminRsvp[] }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const rows = useMemo(
    () => rsvps.filter((r) => (status === 'all' || r.status === status) && includes([r.name, r.email, r.event_title], q)),
    [rsvps, q, status],
  );
  return (
    <>
      <Toolbar searchLabel="Search RSVPs" query={q} onQuery={setQ}>
        <StatusFilter label="Filter RSVPs by status" value={status} onChange={setStatus} options={['registered', 'waitlisted', 'cancelled']} />
      </Toolbar>
      {rsvps.length === 0 ? (
        <AdminEmpty>No RSVPs yet.</AdminEmpty>
      ) : rows.length === 0 ? (
        <AdminEmpty>No RSVPs match your search.</AdminEmpty>
      ) : (
        <Table caption="RSVPs" headers={['Guest', 'Event', 'Seats', 'Status', 'Received', 'Contact']}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-3 py-3">{r.name ?? '—'}</td>
              <td className="px-3 py-3">{r.event_title ?? '—'}</td>
              <td className="px-3 py-3">{r.seats}</td>
              <td className="px-3 py-3"><StatusPill value={r.status} /></td>
              <td className="px-3 py-3">{formatDateTime(r.created_at)}</td>
              <td className="px-3 py-3">{r.email}{r.phone ? ` · ${r.phone}` : ''}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
