import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import React from 'react';
import { formatPriceCents } from '../../../lib/formatPrice';
import CatalogProductCard, { AvailabilityTag, StrengthPips } from '../../../components/catalog/CatalogProductCard';
import ProductGallery from '../../../components/catalog/ProductGallery';
import QuantityHold from '../../../components/catalog/QuantityHold';
import { STRENGTH_LABELS } from '../../../lib/catalogFilters';
import {
  getPublishedProductBySlug,
  getPublishedProducts,
} from '../../../lib/services/publishedContent';

interface Props {
  params: { slug: string };
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getPublishedProductBySlug(params.slug);
  if (!result.success || !result.data) return { title: 'Product details' };
  const { name, brand, shortDescription } = result.data;
  return {
    title: brand ? `${name} · ${brand}` : name,
    description: shortDescription ?? `Details for ${name} from the Metro Greenhouse collection.`,
  };
}

export default async function ProductPage({ params }: Props) {
  const slug = params.slug;
  const [productResult, catalogResult] = await Promise.all([
    getPublishedProductBySlug(slug),
    getPublishedProducts(),
  ]);

  if (!productResult.success) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-20">
        <h1 className="text-3xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
          Product details unavailable
        </h1>
        <p role="status" className="mt-4 text-sm text-[var(--color-muted)]">{productResult.message}</p>
        <Link href="/catalog" className="mt-6 inline-block text-sm text-[var(--color-brass)]">← Back to Collection</Link>
      </div>
    );
  }

  const product = productResult.data;
  if (!product) return notFound();

  const {
    brand,
    name,
    shortDescription,
    origin,
    strength,
    size,
    priceCents,
    callForPrice,
    availability,
    imageSrc,
    imageAlt,
    images,
    isNew,
    staffPick,
    limitedRelease,
  } = product;

  const galleryImages = images ?? (imageSrc ? [{ src: imageSrc, alt: imageAlt }] : []);
  const price = callForPrice ? 'Call to confirm' : formatPriceCents(priceCents);
  const specs = [
    { label: 'Origin', value: origin },
    { label: 'Strength', value: strength ? STRENGTH_LABELS[strength] : undefined },
    { label: 'Size', value: size },
  ].filter((spec) => spec.value);

  const others = catalogResult.success ? catalogResult.data.filter((item) => item.id !== product.id) : [];
  const relatedProducts = [
    ...others.filter((item) => strength && item.strength === strength),
    ...others.filter((item) => !strength || item.strength !== strength),
  ].slice(0, 3);

  return (
    <div className="min-h-screen bg-[var(--color-obsidian)]">
      <nav aria-label="Breadcrumb" className="border-b border-[var(--color-border)] bg-[var(--color-charcoal)]">
        <ol className="mx-auto flex max-w-[1440px] items-center gap-2 px-6 py-4 text-xs text-[var(--color-muted)] lg:px-20">
          <li><Link href="/" className="hover:text-[var(--color-ivory)]">Home</Link></li>
          <li aria-hidden="true"><ChevronRight size={12} /></li>
          <li><Link href="/catalog" className="hover:text-[var(--color-ivory)]">Collection</Link></li>
          <li aria-hidden="true"><ChevronRight size={12} /></li>
          <li aria-current="page" className="text-[var(--color-ivory)]">{name}</li>
        </ol>
      </nav>

      <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-20">
        <div className="mb-24 grid grid-cols-1 gap-16 lg:grid-cols-2">
          <ProductGallery images={galleryImages} productName={name} />

          <div>
            {brand && <p className="mb-2 text-xs uppercase tracking-widest text-[var(--color-brass)]">{brand}</p>}
            <h1
              className="mb-4 font-light leading-tight text-[var(--color-ivory)]"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem,4vw,3rem)' }}
            >
              {name}
            </h1>

            <div className="mb-6 flex flex-wrap items-center gap-3">
              {isNew && <span className="border border-[var(--color-red)] bg-[var(--color-forest)] px-2.5 py-1 text-[10px] tracking-widest text-[var(--color-white)]">NEW ARRIVAL</span>}
              {staffPick && <span className="border border-[var(--color-brass)] px-2.5 py-1 text-[10px] tracking-widest text-[var(--color-brass)]">STAFF PICK</span>}
              {limitedRelease && <span className="border border-[var(--color-limited)] px-2.5 py-1 text-[10px] tracking-widest text-[var(--color-limited)]">LIMITED RELEASE</span>}
              <AvailabilityTag availability={availability ?? 'available'} />
            </div>

            {strength && (
              <div className="mb-6">
                <StrengthPips strength={strength} large />
              </div>
            )}

            <p className="mb-8 text-4xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
              {price ?? <span className="text-base text-[var(--color-muted)]">Price unavailable</span>}
            </p>

            {shortDescription && <p className="mb-8 text-base leading-relaxed text-[#cec6b7]">{shortDescription}</p>}

            <QuantityHold
              productId={product.id}
              productName={name}
              unavailable={availability === 'unavailable'}
              requestsEnabled={productResult.requestsEnabled}
            />

            {availability === 'call' && (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Call to confirm availability</p>
            )}

            {specs.length > 0 && (
              <div className="mt-8 border-t border-[var(--color-border)] pt-8">
                <h2 className="mb-4 text-xs uppercase tracking-widest text-[var(--color-muted)]">Specifications</h2>
                <dl className="border-t border-[var(--color-border)]">
                  {specs.map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between border-b border-[var(--color-border)] py-3">
                      <dt className="text-xs uppercase tracking-widest text-[var(--color-muted)]">{label}</dt>
                      <dd className="text-sm text-[var(--color-ivory)]">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        <section aria-labelledby="related-products">
          <p className="mb-3 text-xs tracking-[0.3em] text-[var(--color-brass)]">YOU MIGHT ALSO LIKE</p>
          <h2 id="related-products" className="mb-8 text-3xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
            Related <em className="text-[var(--color-brass)]">Cigars</em>
          </h2>
          {!catalogResult.success ? (
            <p role="status" className="text-sm text-[var(--color-muted)]">{catalogResult.message}</p>
          ) : relatedProducts.length ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {relatedProducts.map((item) => (
                <CatalogProductCard key={item.id} product={item} />
              ))}
            </div>
          ) : (
            <p role="status" className="text-sm text-[var(--color-muted)]">No other products are currently available.</p>
          )}
        </section>
      </div>
    </div>
  );
}
