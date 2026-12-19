import React from 'react';
import ProductCard from '../ui/ProductCard';
import type ProductUI from '../../types/product';
import { cn } from '../ui/utils';

export interface ProductGridProps {
  products: ProductUI[];
  variant?: 'standard' | 'horizontal' | 'featured' | 'compact';
  onRequestHold?: (id: string) => void;
  phoneHref?: string;
  requestsEnabled?: boolean;
  className?: string;
}

export default function ProductGrid({
  products,
  variant = 'standard',
  onRequestHold,
  phoneHref,
  requestsEnabled = false,
  className,
}: ProductGridProps) {
  return (
    <div className={cn('w-full', className)}>
      {products && products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              variant={variant}
              onRequestHold={onRequestHold}
              phoneHref={phoneHref}
              requestsEnabled={requestsEnabled}
            />
          ))}
        </div>
      ) : (
        <div role="status" aria-live="polite">
          <div className="p-6 border rounded bg-[var(--color-charcoal)]">
            <h3 className="text-lg font-semibold">No products</h3>
            <p className="text-sm text-[var(--color-muted)] mt-2">There are no products to display.</p>
          </div>
        </div>
      )}
    </div>
  );
}
