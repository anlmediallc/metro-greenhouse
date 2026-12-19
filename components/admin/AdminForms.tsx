'use client';
import Link from 'next/link';
import { useState, type FormEvent, type ReactNode } from 'react';
import type { ZodTypeAny } from 'zod';
import {
  EVENT_STATUSES,
  PRODUCT_AVAILABILITY,
  PRODUCT_STATUSES,
  PRODUCT_STRENGTHS,
  brandFormSchema,
  collectErrors,
  eventFormSchema,
  productFormSchema,
  type FieldErrors,
} from '../../lib/admin/schemas';
import type { AdminBrand, AdminEvent, AdminProduct, AdminProductImage } from '../../lib/admin/types';
import { BUSINESS_TIMEZONE, utcIsoToLocalInput } from '../../lib/admin/timezone';
import { eventSlugConflict, isValidDateTime } from '../../lib/admin/eventList';
import { brandSlugConflict } from '../../lib/admin/brandList';
import { slugConflict, slugify } from '../../lib/admin/productList';
import { AdminNotice, DisabledSaveButton } from './AdminUi';

type Values = Record<string, string | boolean>;

const inputCls =
  'w-full rounded border border-[var(--color-border)] bg-[var(--color-charcoal)] px-3 py-2 text-sm text-[var(--color-ivory)]';

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs uppercase tracking-widest text-[var(--color-muted)]">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-[var(--color-unavail-text)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function useAdminForm(schema: ZodTypeAny, initial: Values, extra?: (values: Values) => FieldErrors) {
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [checked, setChecked] = useState(false);
  const set = (k: string, v: string | boolean) => setValues((s) => ({ ...s, [k]: v }));
  const validate = (e: FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(values);
    const found = { ...(extra ? extra(values) : {}), ...(r.success ? {} : collectErrors(r.error)) };
    setErrors(found);
    setChecked(r.success && Object.keys(found).length === 0);
  };
  const text = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    name: id,
    value: String(values[id] ?? ''),
    onChange: (e: { target: { value: string } }) => {
      setChecked(false);
      set(id, e.target.value);
    },
    'aria-invalid': errors[id] ? true : undefined,
    'aria-describedby': errors[id] ? `${id}-error` : undefined,
    className: inputCls,
    ...extra,
  });
  const check = (id: string, label: string) => (
    <label className="flex items-center gap-2 text-sm text-[var(--color-ivory)]">
      <input
        type="checkbox"
        checked={Boolean(values[id])}
        onChange={(e) => {
          setChecked(false);
          set(id, e.target.checked);
        }}
      />
      {label}
    </label>
  );
  const setValue = (k: string, v: string | boolean) => {
    setChecked(false);
    set(k, v);
  };
  return { values, errors, checked, validate, text, check, setValue };
}

function FormFooter({ checked, hasErrors, saveLabel = 'Save changes', cancelHref }: { checked: boolean; hasErrors: boolean; saveLabel?: string; cancelHref?: string }) {
  return (
    <div className="space-y-4 border-t border-[var(--color-border)] pt-4">
      {hasErrors ? <AdminNotice tone="error">Please fix the highlighted fields.</AdminNotice> : null}
      {checked ? <AdminNotice>Validation passed. Nothing was saved.</AdminNotice> : null}
      <div className="flex flex-wrap items-start gap-4">
        <button type="submit" className="rounded border border-[var(--color-brass)] px-4 py-2 text-sm uppercase tracking-widest text-[var(--color-brass)]">
          Check form
        </button>
        <DisabledSaveButton label={saveLabel} />
        {cancelHref ? (
          <Link href={cancelHref} className="rounded px-4 py-2 text-sm uppercase tracking-widest text-[var(--color-muted)] underline">Cancel</Link>
        ) : null}
      </div>
    </div>
  );
}

const opt = (list: readonly string[]) =>
  list.map((o) => (
    <option key={o} value={o}>
      {o}
    </option>
  ));

const sectionCls = 'space-y-4 rounded border border-[var(--color-border)] bg-[var(--color-charcoal)]/40 p-4 sm:p-5';
const legendCls = 'px-1 font-display text-lg text-[var(--color-ivory)]';

export function ImageManager({ images }: { images: AdminProductImage[] }) {
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);
  return (
    <fieldset className={sectionCls}>
      <legend className={legendCls}>Images</legend>
      {sorted.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded border border-dashed border-[var(--color-border)] text-sm text-[var(--color-muted)]" data-testid="image-preview-empty">
          No images attached. Previews will appear here.
        </div>
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sorted.map((img) => (
            <li key={img.id} className="rounded border border-[var(--color-border)] bg-[var(--color-obsidian)] p-2 text-xs">
              <div className="flex aspect-square items-center justify-center rounded bg-[var(--color-burgundy)]/30 text-[var(--color-muted)]" aria-hidden="true">
                Preview
              </div>
              <p className="mt-2 break-words text-[var(--color-ivory)]">{img.alt_text || 'No alt text'}</p>
              <p className="break-all text-[var(--color-muted)]">{img.storage_path}</p>
              <p className="text-[var(--color-muted)]">Position {img.sort_order}</p>
            </li>
          ))}
        </ol>
      )}
      <div>
        <label htmlFor="image-upload" className="mb-1 block text-xs uppercase tracking-widest text-[var(--color-muted)]">
          Upload image
        </label>
        <input id="image-upload" type="file" accept="image/*" disabled aria-describedby="image-upload-note" className="cursor-not-allowed opacity-60" />
        <p id="image-upload-note" className="mt-1 text-xs text-[var(--color-muted)]">
          Uploads, reordering and removal are disabled. Thumbnails stay as placeholders until an approved staging Storage bucket exists; nothing is uploaded or fetched from Storage.
        </p>
      </div>
    </fieldset>
  );
}

export function ProductForm({ product, brands, existingProducts = [] }: { product?: AdminProduct; brands: AdminBrand[]; existingProducts?: AdminProduct[] }) {
  const f = useAdminForm(
    productFormSchema,
    {
      name: product?.name ?? '',
      slug: product?.slug ?? '',
      brand_id: product?.brand_id ?? '',
      short_description: product?.short_description ?? '',
      description: product?.description ?? '',
      origin: product?.origin ?? '',
      strength: product?.strength ?? '',
      size: product?.size ?? '',
      price: product?.price_cents != null ? (product.price_cents / 100).toFixed(2) : '',
      call_for_price: product?.call_for_price ?? false,
      availability: product?.availability ?? 'available',
      status: product?.status ?? 'draft',
      is_new: product?.is_new ?? false,
      staff_pick: product?.staff_pick ?? false,
      limited_release: product?.limited_release ?? false,
    },
    (v): FieldErrors => {
      const errs: FieldErrors = {};
      if (slugConflict(String(v.slug ?? ''), existingProducts, product?.id)) errs.slug = 'Another product already uses this slug.';
      return errs;
    },
  );
  const suggestion = slugify(String(f.values.name ?? ''));
  return (
    <form onSubmit={f.validate} noValidate className="space-y-6" aria-label={product ? 'Edit product' : 'New product'}>
      <AdminNotice tone="warning">Read-only mode: you can check the form, but nothing is saved while admin writes are off.</AdminNotice>

      <fieldset className={sectionCls}>
        <legend className={legendCls}>Basics</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="name" label="Name" error={f.errors.name}><input {...f.text('name', { required: true, maxLength: 160 })} /></Field>
          <Field id="slug" label="Slug" error={f.errors.slug}>
            <input {...f.text('slug', { required: true, maxLength: 120, 'aria-describedby': [f.errors.slug ? 'slug-error' : '', 'slug-help'].filter(Boolean).join(' ') })} />
            <p id="slug-help" className="mt-1 text-xs text-[var(--color-muted)]">
              Lowercase letters, numbers and hyphens. Used in the public URL.
              {suggestion && suggestion !== f.values.slug ? (
                <>
                  {' '}
                  <button type="button" onClick={() => f.setValue('slug', suggestion)} className="text-[var(--color-brass)] underline">
                    Use “{suggestion}”
                  </button>
                </>
              ) : null}
            </p>
          </Field>
          <Field id="brand_id" label="Brand" error={f.errors.brand_id}>
            <select {...f.text('brand_id')}>
              <option value="">No brand</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
        </div>
        <Field id="short_description" label="Short description" error={f.errors.short_description}><input {...f.text('short_description', { maxLength: 300 })} /></Field>
        <Field id="description" label="Description" error={f.errors.description}><textarea rows={5} {...f.text('description', { maxLength: 5000 })} /></Field>
      </fieldset>

      <fieldset className={sectionCls}>
        <legend className={legendCls}>Product attributes</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="strength" label="Strength" error={f.errors.strength}><select {...f.text('strength')}><option value="">Not set</option>{opt(PRODUCT_STRENGTHS)}</select></Field>
          <Field id="origin" label="Origin" error={f.errors.origin}><input {...f.text('origin', { maxLength: 120 })} /></Field>
          <Field id="size" label="Size" error={f.errors.size}><input {...f.text('size', { maxLength: 80 })} /></Field>
        </div>
        <p className="text-xs text-[var(--color-muted)]">
          The current database has no separate category field. Brand, strength and the flags below are the supported ways to classify a product.
        </p>
        <div className="flex flex-wrap gap-5">
          {f.check('is_new', 'New arrival')}
          {f.check('staff_pick', 'Staff pick')}
          {f.check('limited_release', 'Limited release')}
        </div>
      </fieldset>

      <fieldset className={sectionCls}>
        <legend className={legendCls}>Availability and pricing</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="status" label="Publication status" error={f.errors.status}><select {...f.text('status')}>{opt(PRODUCT_STATUSES)}</select></Field>
          <Field id="availability" label="Availability" error={f.errors.availability}><select {...f.text('availability')}>{opt(PRODUCT_AVAILABILITY)}</select></Field>
          <Field id="price" label="Price (USD)" error={f.errors.price}><input {...f.text('price', { inputMode: 'decimal', placeholder: '12.50' })} /></Field>
        </div>
        {f.check('call_for_price', 'Call for price')}
        <p className="text-xs text-[var(--color-muted)]">Draft and archived products are not shown on the public site.</p>
      </fieldset>

      <ImageManager images={product?.images ?? []} />

      {product ? (
        <p className="text-xs text-[var(--color-muted)]">
          Record {product.id} · created {product.created_at.slice(0, 10)} · updated {product.updated_at.slice(0, 10)}
        </p>
      ) : null}
      <FormFooter checked={f.checked} hasErrors={Object.keys(f.errors).length > 0} saveLabel={product ? 'Save changes' : 'Save product'} cancelHref="/admin/products/" />
    </form>
  );
}
export function BrandForm({ brand, existingBrands = [] }: { brand?: AdminBrand; existingBrands?: AdminBrand[] }) {
  const f = useAdminForm(
    brandFormSchema,
    {
      name: brand?.name ?? '',
      slug: brand?.slug ?? '',
      description: brand?.description ?? '',
    },
    (v): FieldErrors => {
      const errs: FieldErrors = {};
      if (brandSlugConflict(String(v.slug ?? ''), existingBrands, brand?.id)) errs.slug = 'Another brand already uses this slug.';
      return errs;
    },
  );
  const suggestion = slugify(String(f.values.name ?? ''));
  return (
    <form onSubmit={f.validate} noValidate className="space-y-6" aria-label={brand ? 'Edit brand' : 'New brand'}>
      <AdminNotice tone="warning">Read-only mode: you can check the form, but nothing is saved while admin writes are off.</AdminNotice>
      <fieldset className={sectionCls}>
        <legend className={legendCls}>Brand details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="name" label="Name" error={f.errors.name}><input {...f.text('name', { required: true, maxLength: 120 })} /></Field>
          <Field id="slug" label="Slug" error={f.errors.slug}>
            <input {...f.text('slug', { required: true, maxLength: 120, 'aria-describedby': [f.errors.slug ? 'slug-error' : '', 'slug-help'].filter(Boolean).join(' ') })} />
            <p id="slug-help" className="mt-1 text-xs text-[var(--color-muted)]">
              Lowercase letters, numbers and hyphens. Used in the public URL.
              {suggestion && suggestion !== f.values.slug ? (
                <>
                  {' '}
                  <button type="button" onClick={() => f.setValue('slug', suggestion)} className="text-[var(--color-brass)] underline">
                    Use “{suggestion}”
                  </button>
                </>
              ) : null}
            </p>
          </Field>
        </div>
        <Field id="description" label="Description" error={f.errors.description}><textarea rows={5} {...f.text('description', { maxLength: 2000 })} /></Field>
        <p className="text-xs text-[var(--color-muted)]">
          Logo: {brand?.logo_path ? <span className="break-all">{brand.logo_path}</span> : 'none set'}. Logo upload is unavailable until an approved staging Storage bucket exists.
        </p>
      </fieldset>
      {brand ? (
        <p className="text-xs text-[var(--color-muted)]">
          Record {brand.id} · created {brand.created_at.slice(0, 10)} · updated {brand.updated_at.slice(0, 10)}
        </p>
      ) : null}
      <FormFooter checked={f.checked} hasErrors={Object.keys(f.errors).length > 0} saveLabel={brand ? 'Save changes' : 'Save brand'} cancelHref="/admin/brands/" />
    </form>
  );
}
export function EventForm({ event, existingEvents = [] }: { event?: AdminEvent; existingEvents?: AdminEvent[] }) {
  const f = useAdminForm(
    eventFormSchema,
    {
      title: event?.title ?? '',
      slug: event?.slug ?? '',
      short_description: event?.short_description ?? '',
      description: event?.description ?? '',
      start_at: utcIsoToLocalInput(event?.start_at),
      end_at: utcIsoToLocalInput(event?.end_at),
      location: event?.location ?? '',
      capacity: event?.capacity != null ? String(event.capacity) : '',
      status: event?.status ?? 'draft',
      age_21_plus: event?.age_21_plus ?? true,
      featured: event?.featured ?? false,
    },
    (v): FieldErrors => {
      const errs: FieldErrors = {};
      if (eventSlugConflict(String(v.slug ?? ''), existingEvents, event?.id)) errs.slug = 'Another event already uses this slug.';
      if (!isValidDateTime(String(v.start_at ?? ''))) errs.start_at = 'Enter a valid start date and time.';
      if (!isValidDateTime(String(v.end_at ?? ''))) errs.end_at = 'Enter a valid end date and time.';
      const cap = String(v.capacity ?? '').trim();
      if (event && /^\d+$/.test(cap) && Number(cap) < event.seats_reserved) {
        errs.capacity = `Capacity cannot be below the ${event.seats_reserved} seats already reserved.`;
      }
      return errs;
    },
  );
  const suggestion = slugify(String(f.values.title ?? ''));
  return (
    <form onSubmit={f.validate} noValidate className="space-y-6" aria-label={event ? 'Edit event' : 'New event'}>
      <AdminNotice tone="warning">Read-only mode: you can check the form, but nothing is saved while admin writes are off.</AdminNotice>

      <fieldset className={sectionCls}>
        <legend className={legendCls}>Basics</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="title" label="Title" error={f.errors.title}><input {...f.text('title', { required: true, maxLength: 160 })} /></Field>
          <Field id="slug" label="Slug" error={f.errors.slug}>
            <input {...f.text('slug', { required: true, maxLength: 120, 'aria-describedby': [f.errors.slug ? 'slug-error' : '', 'slug-help'].filter(Boolean).join(' ') })} />
            <p id="slug-help" className="mt-1 text-xs text-[var(--color-muted)]">
              Lowercase letters, numbers and hyphens. Used in the public URL.
              {suggestion && suggestion !== f.values.slug ? (
                <>
                  {' '}
                  <button type="button" onClick={() => f.setValue('slug', suggestion)} className="text-[var(--color-brass)] underline">
                    Use “{suggestion}”
                  </button>
                </>
              ) : null}
            </p>
          </Field>
        </div>
        <Field id="short_description" label="Short description" error={f.errors.short_description}><input {...f.text('short_description', { maxLength: 300 })} /></Field>
        <Field id="description" label="Description" error={f.errors.description}><textarea rows={5} {...f.text('description', { maxLength: 5000 })} /></Field>
      </fieldset>

      <fieldset className={sectionCls}>
        <legend className={legendCls}>Date and location</legend>
        <p className="text-xs text-[var(--color-muted)]" data-testid="timezone-note">Times are in the business timezone ({BUSINESS_TIMEZONE}) and stored as UTC.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="start_at" label="Starts" error={f.errors.start_at}><input type="datetime-local" {...f.text('start_at')} /></Field>
          <Field id="end_at" label="Ends" error={f.errors.end_at}><input type="datetime-local" {...f.text('end_at')} /></Field>
          <Field id="location" label="Location" error={f.errors.location}><input {...f.text('location', { maxLength: 200 })} /></Field>
        </div>
      </fieldset>

      <fieldset className={sectionCls}>
        <legend className={legendCls}>RSVP and publication</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="capacity" label="Capacity" error={f.errors.capacity}><input {...f.text('capacity', { inputMode: 'numeric' })} /></Field>
          <Field id="status" label="Publication status" error={f.errors.status}><select {...f.text('status')}>{opt(EVENT_STATUSES)}</select></Field>
        </div>
        {event ? (
          <p className="text-sm text-[var(--color-ivory)]" data-testid="rsvp-info">
            Seats reserved: {event.seats_reserved}
            {event.capacity != null ? ` of ${event.capacity}` : ''}
            {event.is_full ? ' — event is full' : ''}. Seat counts are maintained by the RSVP system and are not editable here.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-5">
          {f.check('age_21_plus', '21+ only')}
          {f.check('featured', 'Featured')}
        </div>
        <p className="text-xs text-[var(--color-muted)]">Draft and cancelled events are not open for RSVPs on the public site.</p>
      </fieldset>

      {event ? (
        <p className="text-xs text-[var(--color-muted)]">
          Record {event.id} · created {event.created_at.slice(0, 10)} · updated {event.updated_at.slice(0, 10)}
        </p>
      ) : null}
      <FormFooter checked={f.checked} hasErrors={Object.keys(f.errors).length > 0} saveLabel={event ? 'Save changes' : 'Save event'} cancelHref="/admin/events/" />
    </form>
  );
}
