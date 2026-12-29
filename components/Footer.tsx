import Link from 'next/link';
import MetroLogo from './MetroLogo';

const footerLinks = [
  { label: 'Cigar Collection', href: '/catalog' },
  { label: 'Walk-In Humidor', href: '/humidor' },
  { label: 'Brands', href: '/brands' },
  { label: 'Events', href: '/events' },
  { label: 'Cigar Club', href: '/club' },
  { label: 'Visit Us', href: '/visit' },
];

export default function Footer() {
  return (
    <footer style={{ background: 'var(--color-obsidian)', borderTop: `1px solid var(--color-border)` }}>
      <div className="max-w-[1440px] mx-auto px-6 lg:px-20 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-14">
          <div>
            <Link href="/" className="mb-4 block w-full max-w-[19rem]" aria-label="Metro Greenhouse home">
              <MetroLogo variant="full" className="h-auto w-full" />
            </Link>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>
              A website design preview. Business details, product information, and imagery are being verified.
            </p>
            <p className="text-xs text-[var(--color-muted)]">Official social links pending verification.</p>
          </div>
          <div>
            <p className="text-xs tracking-widest mb-5" style={{ color: 'var(--color-brass)', fontFamily: 'var(--font-body)' }}>SHOP</p>
            {footerLinks.map(({ label, href }) => (
              <Link key={label} href={href} className="block text-sm mb-3 text-[var(--color-muted)] transition-colors hover:text-[var(--color-brass)]" style={{ fontFamily: 'var(--font-body)' }}>{label}</Link>
            ))}
          </div>
          <div>
            <p className="text-xs tracking-widest mb-5" style={{ color: 'var(--color-brass)', fontFamily: 'var(--font-body)' }}>VISIT</p>
            <p className="text-sm mb-3" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>Address: pending verification</p>
            <p className="text-sm mb-3" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>Phone: pending verification</p>
            <p className="text-sm" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>Hours: pending verification</p>
          </div>
          <div>
            <p className="text-xs tracking-widest mb-5" style={{ color: 'var(--color-brass)', fontFamily: 'var(--font-body)' }}>NEWSLETTER</p>
            <p className="text-sm" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>Signup will be available when an approved newsletter service is connected.</p>
          </div>
        </div>

        <div className="pt-8 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
            <p className="text-xs" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>© Metro Greenhouse · Website preview</p>
            <p className="text-xs" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-body)' }}>Privacy, terms, accessibility, and age policy pages are pending review.</p>
          </div>
          <div className="p-4 border text-xs leading-relaxed" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted)', fontFamily: 'var(--font-body)', background: 'var(--color-charcoal)' }}>
            <strong style={{ color: 'var(--color-muted)' }}>PREVIEW NOTICE:</strong> Product, pricing, event, testimonial, social, contact, and business information shown on this site is placeholder content and must be verified before publication.
          </div>
        </div>
      </div>
    </footer>
  );
}
