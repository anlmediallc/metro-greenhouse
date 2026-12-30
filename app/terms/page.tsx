import type { Metadata } from 'next';
import { MetroInfoPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Terms',
  description: `Draft terms for the ${METRO_BUSINESS_INFO.storeName} preview.`,
};

export default function TermsPage() {
  return (
    <MetroInfoPage label="Draft policy · Pending business and legal review" title="Terms">
      <p>
        This preview is intended for adults 21 and older. Sample products, descriptions, and prices are for layout demonstration only. No inventory is represented, and this site does not accept orders or payments.
      </p>
      <p>
        Business terms, service eligibility, taxes, and any retail conditions must be provided and approved before a live service launches.
      </p>
      <p>This is draft copy, not approved terms.</p>
      <p>These draft terms apply to {METRO_BUSINESS_INFO.legalDisplayName} and are not an approved operating agreement or retail policy.</p>
    </MetroInfoPage>
  );
}
