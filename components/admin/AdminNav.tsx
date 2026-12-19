'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export const ADMIN_NAV = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/brands', label: 'Brands' },
  { href: '/admin/events', label: 'Events' },
  { href: '/admin/holds', label: 'Holds' },
  { href: '/admin/rsvps', label: 'RSVPs' },
  { href: '/admin/content', label: 'Site content' },
] as const;

export default function AdminNav() {
  const pathname = (usePathname() || '').replace(/\/$/, '') || '/';
  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {ADMIN_NAV.map((item) => {
          const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`block whitespace-nowrap rounded px-3 py-2 text-sm uppercase tracking-widest ${
                  active
                    ? 'bg-[var(--color-elevated)] text-[var(--color-brass)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ivory)]'
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
