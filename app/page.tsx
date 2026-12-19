import type { Metadata } from 'next';
import { MetroHomePage } from '../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: `${METRO_BUSINESS_INFO.storeName} | Ridgewood, NY`,
  description: `Explore the ${METRO_BUSINESS_INFO.storeName} website preview for adults 21 and over. Online sales are disabled.`,
};

export default function HomePage() {
  return <MetroHomePage />;
}
