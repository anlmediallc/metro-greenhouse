import React from 'react';
import SectionHeading from '../ui/SectionHeading';
import ProductCard from '../ui/ProductCard';
import type ProductUI from '../../types/product';
import Link from 'next/link';

export interface FeaturedProductsProps {
  products: ProductUI[];
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  ctaLabel?: string;
  ctaHref?: string; // default '/catalog'
}

export default function FeaturedProducts({ products, title = 'Featured', subtitle, ctaLabel = 'View catalog', ctaHref = '/catalog' }: FeaturedProductsProps) {
  return (
    <section>
      <SectionHeading title={title} subtitle={subtitle} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} variant="featured" />
        ))}
      </div>

      {ctaHref && (
        <div className="mt-4">
          <Link href={ctaHref} className="text-[var(--color-brass)] underline" aria-label={String(ctaLabel)}>
            {ctaLabel}
          </Link>
        </div>
      )}
    </section>
  );
}
