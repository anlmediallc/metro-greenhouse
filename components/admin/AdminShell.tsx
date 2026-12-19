import type { ReactNode } from 'react';
import AdminNav from './AdminNav';

export default function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 lg:flex-row lg:gap-10">
      <aside className="lg:w-56 lg:shrink-0" data-testid="admin-sidebar">
        <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[var(--color-brass)]">Admin console</p>
        <AdminNav />
        <form method="post" action="/admin/signout/" className="mt-6">
          <button
            type="submit"
            className="w-full rounded border border-[var(--color-border)] px-4 py-2 text-left text-sm uppercase tracking-widest text-[var(--color-ivory)] hover:border-[var(--color-brass)]"
          >
            Sign out
          </button>
        </form>
      </aside>
      <div className="min-w-0 flex-1" data-testid="admin-content">
        {children}
      </div>
    </div>
  );
}
