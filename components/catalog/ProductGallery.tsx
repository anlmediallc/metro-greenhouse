'use client';

import React, { useState } from 'react';
import ImageFrame from '../media/ImageFrame';

export interface GalleryImage {
  src: string;
  alt?: string;
}

export default function ProductGallery({ images, productName }: { images: GalleryImage[]; productName: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div>
      <div className="w-full overflow-hidden bg-[var(--color-elevated)]">
        {current ? (
          <ImageFrame src={current.src} alt={current.alt} fallbackAlt={productName} aspectRatio="4 / 3" priority imgTestId="gallery-main" imgClassName="" />
        ) : (
          <ImageFrame fallbackAlt={productName} aspectRatio="4 / 3" />
        )}
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-3" aria-label="Product images">
          {images.map((image, index) => (
            <li key={`${image.src}-${index}`}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-pressed={index === active}
                className={`block h-16 w-16 overflow-hidden border bg-[var(--color-elevated)] ${
                  index === active ? 'border-[var(--color-brass)]' : 'border-[var(--color-border)] opacity-70 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.src} alt="" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
