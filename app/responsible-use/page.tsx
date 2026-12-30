import type { Metadata } from 'next';
import { MetroInfoPage } from '../../components/metro/MetroPages';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: 'Responsible use',
  description: `Responsible-use information for the ${METRO_BUSINESS_INFO.storeName} preview.`,
};

export default function ResponsibleUsePage() {
  return (
    <MetroInfoPage label="For adults 21 and over" title="Responsible use">
      <p>
        Follow product label instructions. Keep cannabis in its original packaging and secured away from children and pets. Do not drive or operate machinery under the influence.
      </p>
      <p>
        If someone accidentally consumes cannabis, contact the Poison Center. For substance-use support, call 1-877-846-7369, text HOPENY to 467369, or visit{' '}
        <a href="https://oasas.ny.gov/hopeline">oasas.ny.gov/hopeline</a>. See{' '}
        <a href="https://cannabis.ny.gov/part-129-guidance">NY OCM Part 129 guidance</a> for advertising and warning requirements.
      </p>
      <p>This draft content requires review before publication.</p>
      <p>Legal identity: {METRO_BUSINESS_INFO.legalDisplayName}. This responsible-use information does not establish a license or approval.</p>
    </MetroInfoPage>
  );
}
