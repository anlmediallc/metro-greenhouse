import type { Metadata } from 'next';
import { MetroInfoPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: `About ${METRO_BUSINESS_INFO.storeName}`,
  description: `About the ${METRO_BUSINESS_INFO.storeName} website preview.`,
};

export default function AboutPage() {
  return (
    <MetroInfoPage label="About us" title={METRO_BUSINESS_INFO.storeName}>
      <p>
        This is a draft overview for the proposed Ridgewood premises, pending OCM verification. Business history, licensed business identity, license details, and services have not been verified for publication.
      </p>
      <p>
        This site is a design preview for adults 21 and older. It does not show live inventory or accept orders or payments.
      </p>
      <p>Legal identity: {METRO_BUSINESS_INFO.legalDisplayName}. This identity is retained from the client-approved DOS filing receipt and is not an OCM license certificate. OCM license status and premises approval are not verified.</p>
    </MetroInfoPage>
  );
}
