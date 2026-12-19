import type { Metadata } from 'next';
import CatalogBrowser from '../../components/catalog/CatalogBrowser';
import { getPublishedProducts } from '../../lib/services/publishedContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cigar Collection',
  description: 'Browse the published Prince Optimo cigar collection by brand, strength and availability.',
};

const statusClass = 'border border-[var(--color-border)] p-6 text-sm text-[var(--color-muted)]';

export default async function Catalog({ searchParams }: { searchParams?: { brand?: string | string[] } }) {
  const result = await getPublishedProducts();
  const brandParam = searchParams?.brand;
  const initialBrands = (Array.isArray(brandParam) ? brandParam : brandParam ? [brandParam] : []).slice(0, 5);

  return (
    <div className="min-h-screen bg-[var(--color-obsidian)]">
      <div className="border-b border-[var(--color-border)] bg-[var(--color-charcoal)]">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-20">
          <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">WALK-IN HUMIDOR</p>
          <h1 className="font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.5rem,5vw,4rem)' }}>
            Cigar <em className="text-[var(--color-brass)]">Collection</em>
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-20">
        {!result.success ? (
          <p role="status" className={statusClass}>
            {result.message}
          </p>
        ) : result.data.length ? (
          <CatalogBrowser products={result.data} initialBrands={initialBrands} />
        ) : (
          <p role="status" className={statusClass}>
            No published products are currently available.
          </p>
        )}
      </div>
    </div>
  );
}
