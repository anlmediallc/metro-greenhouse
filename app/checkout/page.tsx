import type { Metadata } from 'next';
import { MetroCheckoutPreview } from '../../components/metro/MetroPages';

export const metadata: Metadata = {
  title: 'Pickup checkout preview',
  description: 'A non-transactional checkout layout preview. Ordering and payments are disabled.',
  robots: { index: false, follow: false, nocache: true },
};

export default function CheckoutPage() {
  return <MetroCheckoutPreview />;
}
