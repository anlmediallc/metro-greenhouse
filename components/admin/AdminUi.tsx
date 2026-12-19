import type { ReactNode } from 'react';
import Link from 'next/link';

export const WRITES_DISABLED_REASON =
  'Saving is disabled until an isolated staging Supabase project is configured and approved. Nothing is written to the live database.';

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl text-[var(--color-ivory)] sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-[var(--color-muted)]">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function AdminNotice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning' | 'error';
  children: ReactNode;
}) {
  const color =
    tone === 'error'
      ? 'border-[var(--color-unavail)] text-[var(--color-unavail-text)]'
      : tone === 'warning'
        ? 'border-[var(--color-brass)] text-[var(--color-ivory)]'
        : 'border-[var(--color-border)] text-[var(--color-muted)]';
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mb-6 rounded border bg-[var(--color-charcoal)] px-4 py-3 text-sm ${color}`}
    >
      {children}
    </div>
  );
}

export function AdminUnavailable({ message, failed = false }: { message: string; failed?: boolean }) {
  return (
    <AdminNotice tone={failed ? 'error' : 'warning'}>
      <strong className="block">{failed ? 'Could not load data' : 'Live data unavailable'}</strong>
      {message}
    </AdminNotice>
  );
}

export function AdminEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded border border-dashed border-[var(--color-border)] p-8 text-center text-sm text-[var(--color-muted)]">
      {children}
    </div>
  );
}

export function StatCard({ label, value, href }: { label: string; value: number | null; href: string }) {
  return (
    <Link
      href={href}
      className="block rounded border border-[var(--color-border)] bg-[var(--color-charcoal)] p-5 hover:border-[var(--color-brass)]"
    >
      <p className="text-xs uppercase tracking-widest text-[var(--color-muted)]">{label}</p>
      <p className="mt-2 font-display text-3xl text-[var(--color-ivory)]">
        {value === null ? <span aria-label="Unavailable">—</span> : value}
      </p>
    </Link>
  );
}

export function StatusPill({ value }: { value: string }) {
  return (
    <span className="inline-block rounded-full border border-[var(--color-border)] px-2 py-0.5 text-xs capitalize text-[var(--color-ivory)]">
      {value.replace('_', ' ')}
    </span>
  );
}

export function DisabledSaveButton({ label = 'Save changes' }: { label?: string }) {
  return (
    <div>
      <button
        type="button"
        disabled
        aria-describedby="writes-disabled-note"
        className="cursor-not-allowed rounded border border-[var(--color-border)] px-4 py-2 text-sm uppercase tracking-widest text-[var(--color-muted)] opacity-60"
      >
        {label}
      </button>
      <p id="writes-disabled-note" className="mt-2 text-xs text-[var(--color-muted)]">
        {WRITES_DISABLED_REASON}
      </p>
    </div>
  );
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}
