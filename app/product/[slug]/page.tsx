import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MetroProductDetailPage } from '../../../components/metro/MetroPages';
import { METRO_PREVIEW_PRODUCTS } from '../../../data/metroGreenhousePreview';

export const metadata: Metadata = {
  title: 'Sample product details',
  description: 'Non-transactional sample product detail layout.',
};

export default function MetroProductPage({ params }: { params: { slug: string } }) {
  const product = METRO_PREVIEW_PRODUCTS.find((item) => item.slug === params.slug);
  if (!product) notFound();

  return <MetroProductDetailPage product={product} />;
}
