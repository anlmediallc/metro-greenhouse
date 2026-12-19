import React from 'react';
import SectionHeading from '../ui/SectionHeading';
import ProductGrid from './ProductGrid';
import type ProductUI from '../../types/product';
import Link from 'next/link';

export interface NewArrivalsProps {
  products: ProductUI[];
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  ctaLabel?: string;
  ctaHref?: string; // default '/catalog'
  variant?: 'standard' | 'horizontal' | 'featured' | 'compact';
}

export default function NewArrivals({ products, title = 'New arrivals', subtitle, ctaLabel = 'See all', ctaHref = '/catalog', variant = 'standard' }: NewArrivalsProps) {
  return (
    <section>
      <SectionHeading title={title} subtitle={subtitle} />

      <ProductGrid products={products} variant={variant} />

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
