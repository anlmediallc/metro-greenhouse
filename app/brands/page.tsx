import type { Metadata } from 'next';
import BrandDirectory from '../../components/brands/BrandDirectory';
import { buildBrandDirectory } from '../../lib/brandDirectory';
import { getPublishedBrands, getPublishedProducts } from '../../lib/services/publishedContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Brand Directory',
  description: 'Browse the brands in the Metro Greenhouse catalog.',
};

const statusClass = 'border border-[var(--color-border)] p-6 text-sm text-[var(--color-muted)]';

export default async function BrandsPage() {
  const [brandsResult, productsResult] = await Promise.all([getPublishedBrands(), getPublishedProducts()]);
  const brands = brandsResult.success
    ? buildBrandDirectory(brandsResult.data, productsResult.success ? productsResult.data : null)
    : [];

  return (
    <div className="min-h-screen bg-[var(--color-obsidian)]">
      <div className="border-b border-[var(--color-border)] bg-[var(--color-charcoal)]">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-20">
          <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">WHAT WE CARRY</p>
          <h1 className="font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem,5vw,4rem)' }}>
            Brand <em className="text-[var(--color-brass)]">Directory</em>
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-12 lg:px-20">
        {!brandsResult.success ? (
          <p role="status" className={statusClass}>
            {brandsResult.message}
          </p>
        ) : brands.length === 0 ? (
          <p role="status" className={statusClass}>
            No published brands are currently available.
          </p>
        ) : (
          <BrandDirectory brands={brands} />
        )}
      </div>
    </div>
  );
}
