import Link from 'next/link';
import type ProductUI from '../../types/product';
import { formatPriceCents } from '../../lib/formatPrice';
import { AVAILABILITY_LABELS, STRENGTH_LABELS, STRENGTH_ORDER } from '../../lib/catalogFilters';
import ImageFrame from '../media/ImageFrame';

export function StrengthPips({ strength, large = false }: { strength?: ProductUI['strength']; large?: boolean }) {
  if (!strength) return null;
  const count = STRENGTH_ORDER.indexOf(strength) + 1;
  return (
    <div className="flex items-center gap-1" data-testid="strength-pips">
      {STRENGTH_ORDER.map((step, index) => (
        <span
          key={step}
          aria-hidden="true"
          className={`${large ? 'h-1.5 w-6' : 'h-1 w-4'} ${index < count ? 'bg-[var(--color-brass)]' : 'bg-[var(--color-border)]'}`}
        />
      ))}
      <span className={`ml-1.5 text-[var(--color-muted)] ${large ? 'text-sm' : 'text-xs'}`}>
        <span className="sr-only">Strength: </span>
        {STRENGTH_LABELS[strength]}
      </span>
    </div>
  );
}

const availabilityColor: Record<string, string> = {
  available: 'var(--color-available)',
  limited: 'var(--color-limited)',
  call: 'var(--color-limited)',
  unavailable: 'var(--color-unavail-text)',
};

export function AvailabilityTag({ availability = 'available' }: { availability?: string }) {
  const color = availabilityColor[availability] ?? availabilityColor.available;
  return (
    <span className="border px-2 py-1 text-[10px] uppercase tracking-widest" style={{ color, borderColor: color }}>
      {AVAILABILITY_LABELS[availability] ?? AVAILABILITY_LABELS.available}
    </span>
  );
}

export default function CatalogProductCard({ product }: { product: ProductUI }) {
  const { slug, brand, name, origin, strength, priceCents, callForPrice, availability, imageSrc, imageAlt, isNew, staffPick, limitedRelease } = product;
  const price = callForPrice ? 'Call to confirm' : formatPriceCents(priceCents) ?? 'Price unavailable';

  return (
    <article className="group flex flex-col border border-[var(--color-border)] bg-[var(--color-charcoal)] transition-colors duration-300 hover:border-[var(--color-brass)] focus-within:border-[var(--color-brass)]">
      <Link
        href={`/catalog/${slug}`}
        className="relative block overflow-hidden bg-[var(--color-elevated)]"
        aria-label={`View details for ${name}`}
      >
        <ImageFrame
          src={imageSrc}
          alt={imageAlt}
          fallbackAlt={name}
          aspectRatio="4 / 3"
          imgClassName="transition-transform duration-700 group-hover:scale-105"
        />
        {isNew && (
          <span className="absolute left-3 top-3 border border-[var(--color-red)] bg-[var(--color-forest)] px-2 py-1 text-[9px] tracking-widest text-[var(--color-white)]">NEW</span>
        )}
        {staffPick && (
          <span className="absolute right-3 top-3 border border-[var(--color-brass)] bg-[var(--color-elevated)] px-2 py-1 text-[9px] tracking-widest text-[var(--color-brass)]">
            STAFF PICK
          </span>
        )}
        {limitedRelease && !staffPick && (
          <span className="absolute right-3 top-3 border border-[var(--color-limited)] bg-[var(--color-elevated)] px-2 py-1 text-[9px] tracking-widest text-[var(--color-limited)]">
            LIMITED
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        {brand && <p className="mb-1 text-xs uppercase tracking-widest text-[var(--color-brass)]">{brand}</p>}
        <h3 className="mb-1 text-xl font-light leading-snug" style={{ fontFamily: 'var(--font-display)' }}>
          <Link href={`/catalog/${slug}`} className="text-[var(--color-ivory)] hover:text-[var(--color-brass)]">
            {name}
          </Link>
        </h3>
        {origin && <p className="mb-3 text-xs text-[var(--color-muted)]">{origin}</p>}
        <StrengthPips strength={strength} />
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
          <span className="text-xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
            {price}
          </span>
          <AvailabilityTag availability={availability} />
        </div>
      </div>
    </article>
  );
}
