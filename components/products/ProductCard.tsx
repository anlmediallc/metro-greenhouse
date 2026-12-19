import UIProductCard from '../../components/ui/ProductCard';
import type ProductUI from '../../types/product';

// Adapter: export the canonical UI ProductCard implementation
export default function ProductCardAdapter({ product }: { product?: Partial<ProductUI> }) {
  const p: ProductUI = {
    id: (product?.id as string) ?? product?.slug ?? 'legacy',
    slug: (product?.slug as string) ?? 'legacy',
    name: (product?.name as string) ?? 'Cigar Name',
    shortDescription: product?.shortDescription ?? undefined,
    origin: (product?.origin as string) ?? undefined,
  strength: (product?.strength as ProductUI['strength']) ?? 'mild',
    size: (product?.size as string) ?? undefined,
  priceCents: (product?.priceCents as number | undefined) ?? undefined,
  availability: (product?.availability as ProductUI['availability']) ?? 'available',
    imageSrc: (product?.imageSrc as string) ?? undefined,
    imageAlt: (product?.imageAlt as string) ?? undefined,
  } as ProductUI;

  return <UIProductCard product={p} variant="standard" />;
}
