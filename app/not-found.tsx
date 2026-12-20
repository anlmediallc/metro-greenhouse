import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">404</p>
      <h1 className="text-4xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
        This page could <em className="text-[var(--color-brass)]">not be found</em>
      </h1>
      <p className="mt-4 text-sm text-[var(--color-muted)]">This page is unavailable. Use the links below to continue browsing METRO GREENHOUSE.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3 text-xs tracking-[0.14em]">
        <Link href="/" className="bg-[var(--color-brass)] px-6 py-3 text-[var(--color-obsidian)] hover:bg-[var(--color-brass-hover)]">HOME</Link>
        <Link href="/menu/" className="border border-[var(--color-border)] px-6 py-3 text-[var(--color-ivory)] hover:border-[var(--color-brass)]">SAMPLE MENU</Link>
        <Link href="/contact/" className="border border-[var(--color-border)] px-6 py-3 text-[var(--color-ivory)] hover:border-[var(--color-brass)]">CONTACT / LOCATION</Link>
      </div>
    </div>
  );
}
