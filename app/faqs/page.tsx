import type { Metadata } from 'next';
import { MetroFaqPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Frequently asked questions',
  description: `Draft answers about the ${METRO_BUSINESS_INFO.storeName} website preview.`,
};

export default function FAQsPage() {
  return <MetroFaqPage />;
}
