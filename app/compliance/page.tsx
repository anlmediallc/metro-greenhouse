import type { Metadata } from 'next';
import { MetroCompliancePage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Compliance status',
  description: `Read-only New York OCM compliance preparation status for the ${METRO_BUSINESS_INFO.storeName} preview.`,
  robots: { index: false, follow: false, nocache: true },
};

export default function CompliancePage() {
  return <MetroCompliancePage />;
}
