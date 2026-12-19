'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center" role="alert">
      <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">SOMETHING WENT WRONG</p>
      <h1 className="text-4xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
        This page <em className="text-[var(--color-brass)]">could not load</em>
      </h1>
      <p className="mt-4 text-sm text-[var(--color-muted)]">Please try again. If the problem continues, return to the homepage.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3 text-xs tracking-[0.14em]">
        <button type="button" onClick={reset} className="bg-[var(--color-brass)] px-6 py-3 text-[var(--color-obsidian)] hover:bg-[var(--color-brass-hover)]">TRY AGAIN</button>
        <Link href="/" className="border border-[var(--color-border)] px-6 py-3 text-[var(--color-ivory)] hover:border-[var(--color-brass)]">HOME</Link>
      </div>
    </div>
  );
}
