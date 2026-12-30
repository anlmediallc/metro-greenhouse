import type { Metadata } from 'next';
import { MetroInfoPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: `Draft privacy notice for the ${METRO_BUSINESS_INFO.storeName} preview.`,
};

export default function PrivacyPage() {
  return (
    <MetroInfoPage label="Draft policy · Pending business and legal review" title="Privacy policy">
      <p>
        This preview uses browser session storage for a yes/no age confirmation. It does not ask for a date of birth, payment details, or marketing subscriptions. The production policy must be updated after the business confirms its service providers, data handled, retention periods, and privacy contact.
      </p>
      <p>This is draft copy, not an approved privacy policy.</p>
      <p>Draft policies for {METRO_BUSINESS_INFO.legalDisplayName} require business and legal review before publication.</p>
    </MetroInfoPage>
  );
}
