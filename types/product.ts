export type ProductAvailability = 'available' | 'limited' | 'call' | 'unavailable';

export interface ProductUI {
  id: string;
  slug: string;
  brand?: string;
  name: string;
  shortDescription?: string;
  origin?: string;
  strength?: 'mild' | 'medium' | 'medium-full' | 'full';
  size?: string; // vitola or size string
  priceCents?: number; // price in cents (minor currency unit). Use number for cents to avoid ambiguity.
  callForPrice?: boolean;
  availability?: ProductAvailability;
  imageAlt?: string;
  imageSrc?: string;
  /** All published images in display order; present only when a product has more than one. */
  images?: { src: string; alt?: string }[];
  isNew?: boolean;
  staffPick?: boolean;
  limitedRelease?: boolean;
}

export default ProductUI;
