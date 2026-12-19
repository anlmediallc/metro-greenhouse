import type ProductUI from '../../types/product';
import type { ProductRow } from '../../types/database/product-row';
import type { BrandRow } from '../../types/database/brand-row';
import type { ProductImageRow } from '../../types/database/product-image-row';
import { toPublicImageSource } from './imagePath';

export function mapProductRowToUI(
  row: ProductRow,
  brand?: BrandRow,
  image?: ProductImageRow,
  allImages: ProductImageRow[] = [],
): ProductUI {
  const images = allImages.flatMap((img) => {
    const src = toPublicImageSource(img.storage_path);
    return src ? [{ src, alt: img.alt_text ?? undefined }] : [];
  });
  return {
    id: row.id,
    slug: row.slug,
    brand: brand?.name,
    name: row.name,
    shortDescription: row.short_description ?? undefined,
    origin: row.origin ?? undefined,
    strength: row.strength ?? undefined,
    size: row.size ?? undefined,
    priceCents: typeof row.price_cents === 'number' ? row.price_cents : undefined,
    callForPrice: !!row.call_for_price,
    availability: row.availability,
    imageSrc: toPublicImageSource(image?.storage_path),
    imageAlt: image?.alt_text ?? undefined,
    isNew: !!row.is_new,
    staffPick: !!row.staff_pick,
    limitedRelease: !!row.limited_release,
    ...(images.length > 1 ? { images } : {}),
  };
}
