import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { BRAND_BACKDROP } from '../../lib/content/backdrop';

export function PageHero({
  eyebrow,
  title,
  description,
  imageNote,
  actions,
  tall = false,
}: {
  eyebrow: string;
  title: ReactNode;
  description: string;
  imageNote: string;
  actions?: ReactNode;
  tall?: boolean;
}) {
  return (
    <section
      className={`relative isolate flex items-center overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-obsidian)] ${tall ? 'min-h-[640px] lg:min-h-[80vh]' : 'min-h-[420px] lg:min-h-[50vh]'}`}
    >
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: BRAND_BACKDROP }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(13,13,13,0.96)_0%,rgba(13,13,13,0.8)_50%,rgba(13,13,13,0.4)_100%)]" />
      <div className="mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-20">
        <p className="mb-5 text-[10px] tracking-[0.35em] text-[var(--color-brass)] sm:text-xs">{eyebrow}</p>
        <h1
          className="max-w-3xl font-light leading-none text-[var(--color-ivory)]"
          style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem,6vw,5rem)' }}
        >
          {title}
        </h1>
        <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-[#cec6b7] sm:text-lg">{description}</p>
        {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
        <p className="mt-6 text-[10px] text-white/70">{imageNote}</p>
      </div>
    </section>
  );
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 bg-[var(--color-brass)] px-6 py-4 text-[10px] tracking-[0.14em] text-[var(--color-obsidian)] transition-colors hover:bg-[var(--color-brass-hover)] sm:px-8 sm:text-xs"
    >
      {children} <ArrowRight size={15} aria-hidden="true" />
    </Link>
  );
}

export function SecondaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 border border-white/40 px-6 py-4 text-[10px] tracking-[0.14em] text-[var(--color-ivory)] transition-colors hover:border-[var(--color-brass)] hover:text-[var(--color-brass)] sm:px-8 sm:text-xs"
    >
      {children}
    </Link>
  );
}

export function PageSectionHeading({
  eyebrow,
  children,
  description,
}: {
  eyebrow: string;
  children: ReactNode;
  description?: string;
}) {
  return (
    <div className="mb-10 max-w-2xl sm:mb-12">
      <p className="mb-3 text-[10px] tracking-[0.3em] text-[var(--color-brass)] sm:text-xs">{eyebrow}</p>
      <h2
        className="font-light leading-tight text-[var(--color-ivory)]"
        style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.2rem,4vw,3.5rem)' }}
      >
        {children}
      </h2>
      {description && <p className="mt-4 text-sm leading-relaxed text-[var(--color-muted)]">{description}</p>}
    </div>
  );
}

export function PendingCard({ icon, label, note }: { icon?: ReactNode; label: string; note?: string }) {
  return (
    <div className="flex flex-col border border-[var(--color-border)] bg-[var(--color-elevated)] p-5 sm:p-6" data-testid="pending-card">
      {icon && <span className="mb-4 text-[var(--color-brass)]" aria-hidden="true">{icon}</span>}
      <p className="text-sm text-[var(--color-ivory)]">{label}</p>
      <p className="mt-2 text-[10px] tracking-[0.12em] text-[var(--color-muted)]">{note ?? 'PENDING VERIFICATION'}</p>
    </div>
  );
}
