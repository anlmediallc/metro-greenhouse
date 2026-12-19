import type { Metadata } from 'next';
import { MetroMenuPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Shop / Menu',
  description: `Sample ${METRO_BUSINESS_INFO.storeName} catalog layout. Products are not for sale and inventory is not live.`,
};

export default function MenuPage({
  searchParams,
}: {
  searchParams?: { category?: string | string[] };
}) {
  const category = Array.isArray(searchParams?.category)
    ? searchParams.category[0]
    : searchParams?.category;

  return <MetroMenuPage initialCategory={category ?? 'All'} />;
}
