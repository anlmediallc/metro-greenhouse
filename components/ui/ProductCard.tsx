import React from 'react';
import Card from './Card';
import Button from './Button';
import { Badge } from './badge';
import StrengthIndicator from './strength-indicator';
import AvailabilityBadge from './availability-badge';
import type ProductUI from '../../types/product';
import { cn } from './utils';
import Link from 'next/link';
import HoldTrigger from './HoldTrigger';
import ImageFrame from '../media/ImageFrame';

export type ProductCardVariant = 'standard' | 'horizontal' | 'featured' | 'compact';

export interface ProductCardProps {
  product: ProductUI;
  variant?: ProductCardVariant;
  onRequestHold?: (id: string) => void; // UI-only
  phoneHref?: string; // optional tel: href for Call to Confirm
  requestsEnabled?: boolean;
}

function Price({ priceCents, callForPrice }: { priceCents?: number; callForPrice?: boolean }) {
  if (callForPrice) return <span className="text-sm font-medium">Call to confirm</span>;
  if (typeof priceCents === 'number') {
    const value = priceCents / 100;
    // Guard against unexpected numeric values
    if (!isFinite(value) || Number.isNaN(value)) {
      return <span className="text-sm text-[var(--color-muted)]">Price unavailable</span>;
    }

    try {
      const fmt = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
      return <span className="text-sm font-medium">{fmt.format(value)}</span>;
    } catch {
      return <span className="text-sm font-medium">${value.toFixed(2)}</span>;
    }
  }
  return <span className="text-sm text-[var(--color-muted)]">Price unavailable</span>;
}

export default function ProductCard({
  product,
  variant = 'standard',
  onRequestHold,
  phoneHref,
  requestsEnabled = false,
}: ProductCardProps) {
  const { id, slug, brand, name, shortDescription, origin, strength, size, priceCents, callForPrice, availability, imageSrc, imageAlt, isNew, staffPick, limitedRelease } = product;

  const imageNode = (
    <div className={variant === 'compact' ? 'h-20' : undefined}>
      <ImageFrame src={imageSrc} alt={imageAlt} fallbackAlt={name} aspectRatio={variant === 'compact' ? '16 / 5' : '4 / 3'} />
    </div>
  );

  const details = (
    <div className="flex-1">
      <h3 className="text-sm font-semibold leading-tight">{brand ? `${brand} — ${name}` : name}</h3>
      {shortDescription && <p className="text-sm text-[var(--color-muted)] truncate">{shortDescription}</p>}
      <div className="mt-2 flex items-center gap-3">
        {strength && <StrengthIndicator strength={strength} compact label={undefined} />}
        {size && <span className="text-sm text-[var(--color-muted)]">{size}</span>}
      </div>
          <div className="mt-3 flex items-center gap-3">
            <Price priceCents={priceCents} callForPrice={callForPrice} />
          <AvailabilityBadge availability={availability ?? 'available'} />
        </div>
    </div>
  );

  return (
    <Card as="article" className={cn(variant === 'horizontal' ? 'flex gap-4 items-start' : '')}>
      {imageNode}
      <div className="p-3 flex flex-col gap-3">
        {isNew && <Badge variant="brand">New</Badge>}
        {staffPick && <Badge className="ml-2" variant="default">Staff pick</Badge>}
        {limitedRelease && <Badge className="ml-2" variant="outline">Limited</Badge>}

        {details}

        <div className="mt-3 flex items-center gap-3">
          {/* Product details link must be a separate control, not wrapping the card */}
          <Link href={`/catalog/${slug}`} className="text-[var(--color-brass)] underline" aria-label={`View details for ${name}`}>
            Details
          </Link>

          {/* Only pass an event handler when a callback is provided to avoid serializing functions from server -> client */}
          {onRequestHold ? (
            <Button variant="outline" size="sm" onClick={() => onRequestHold(id)}>
              Request hold
            </Button>
          ) : (
            <HoldTrigger
              productId={id}
              productName={name}
              unavailable={availability === 'unavailable'}
              requestsEnabled={requestsEnabled}
              size="sm"
            />
          )}

          {phoneHref ? (
            <a href={phoneHref} className="text-sm text-[var(--color-brass)] underline" aria-label={`Call to confirm for ${name}`}>Call to confirm</a>
          ) : (
            availability === 'call' && (
              <span className="text-sm text-[var(--color-muted)]">Call to confirm availability</span>
            )
          )}
        </div>
        {origin && <div className="text-sm text-[var(--color-muted)]">Origin: {origin}</div>}
      </div>
    </Card>
  );
}
