import type { CSSProperties } from 'react';

export interface ImageFrameProps {
  src?: string;
  alt?: string;
  fallbackAlt: string;
  /** CSS aspect-ratio, e.g. "4 / 3". Keeps every card the same shape. */
  aspectRatio?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  imgTestId?: string;
}

export default function ImageFrame({
  src,
  alt,
  fallbackAlt,
  aspectRatio = '4 / 3',
  priority = false,
  className = '',
  imgClassName = '',
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  imgTestId,
}: ImageFrameProps) {
  const style: CSSProperties = { aspectRatio };
  return (
    <div className={`relative w-full overflow-hidden bg-[var(--color-elevated)] ${className}`} style={style}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt ?? fallbackAlt}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          data-testid={imgTestId}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      ) : (
        <div
          role="img"
          aria-label="No image available"
          className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[linear-gradient(135deg,#2a1d17,#141414)] text-center text-[var(--color-muted)]"
        >
          <span className="text-[9px] tracking-[0.2em] text-[var(--color-brass)]">METRO GREENHOUSE</span>
          <span className="text-xs">Photography coming soon</span>
        </div>
      )}
    </div>
  );
}
