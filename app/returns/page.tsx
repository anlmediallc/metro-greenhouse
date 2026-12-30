import type { Metadata } from 'next';
import { MetroInfoPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Cancellation and returns',
  description: `Draft cancellation and returns information for the ${METRO_BUSINESS_INFO.storeName} preview.`,
};

export default function ReturnsPage() {
  return (
    <MetroInfoPage label="Draft policy · Pending business and legal review" title="Cancellation and returns">
      <p>
        No orders can be placed through this preview. Cancellation, refund, and return policies have not been supplied or approved.
      </p>
      <p>This is draft copy only. An approved policy is required before any ordering service launches.</p>
      <p>Draft policy for {METRO_BUSINESS_INFO.legalDisplayName}; no return or cancellation terms are represented as approved.</p>
    </MetroInfoPage>
  );
}
