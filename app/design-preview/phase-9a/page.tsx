import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Phase9APreview from '../../../components/designPreview/Phase9APreview';
import { METRO_BUSINESS_INFO } from '../../../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  title: { absolute: `${METRO_BUSINESS_INFO.storeName} Phase 9A Design Preview` },
  description: `A non-transactional ${METRO_BUSINESS_INFO.storeName} frontend design prototype.`,
  robots: { index: false, follow: false, nocache: true },
};

export default function Phase9ADesignPreviewPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  return <Phase9APreview />;
}
