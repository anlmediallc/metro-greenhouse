import type { Metadata } from 'next';
import { MetroContactPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Contact / Location',
  description: `Proposed ${METRO_BUSINESS_INFO.storeName} premises in Ridgewood, New York; pending OCM verification.`,
};

export default function ContactPage() {
  return <MetroContactPage />;
}
