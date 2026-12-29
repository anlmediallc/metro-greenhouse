import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import MetroLogo from '../MetroLogo';

// Presentational only (no hooks), so it works in both server and client components.
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-obsidian px-4 py-10 font-body text-ivory">
      <div className="w-full max-w-md">
        <MetroLogo variant="full" className="mx-auto h-auto w-full max-w-[18rem]" priority />
        <div className="mt-5 border border-border border-t-4 border-t-greenhouseRed bg-charcoal px-6 py-8 shadow-2xl shadow-black/60 sm:px-10 sm:py-10">
          <h1 className="font-display text-3xl font-semibold leading-tight text-ivory">{title}</h1>
          {subtitle ? <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-muted">Authorised staff only</p>
      </div>
    </main>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
};

export function AuthField({ id, label, hint, error, className, ...input }: FieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium tracking-wide text-ivory">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`mt-2 block w-full rounded-none border bg-obsidian px-4 py-3 text-base text-ivory placeholder:text-muted focus:border-brass ${
          error ? 'border-red-400' : 'border-border'
        } ${className ?? ''}`}
        {...input}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AuthAlert({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
  const tone = kind === 'error' ? 'border-red-400/60 bg-charcoal text-red-100' : 'border-brass/60 bg-brass/10 text-ivory';
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`border px-4 py-3 text-sm leading-relaxed ${tone}`}>
      {children}
    </div>
  );
}

export function AuthButton({ busy, busyLabel, children, ...rest }: { busy?: boolean; busyLabel: string; children: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'>) {
  return (
    <button
      type="submit"
      disabled={busy}
      aria-busy={busy || undefined}
      className="w-full bg-brass px-6 py-3 text-sm font-semibold uppercase tracking-widest text-obsidian transition-colors hover:bg-brassHover disabled:cursor-not-allowed disabled:opacity-60"
      {...rest}
    >
      {busy ? busyLabel : children}
    </button>
  );
}

export const authLinkClass = 'text-sm text-brass underline underline-offset-4 hover:text-brassHover';
