import './globals.css';
import '../design/tokens.css';
import '../design/fonts.css';
import type { Metadata } from 'next';
import { ReactNode } from 'react';
import AgeGate from '../components/AgeGate';
import PublicSiteChrome from '../components/PublicSiteChrome';
import { METRO_BUSINESS_INFO } from '../data/metroGreenhouseBusiness';

export const metadata: Metadata = {
  metadataBase: new URL(METRO_BUSINESS_INFO.siteUrl),
  title: {
    default: `${METRO_BUSINESS_INFO.storeName} | Ridgewood, NY`,
    template: `%s | ${METRO_BUSINESS_INFO.storeName}`,
  },
  description: `${METRO_BUSINESS_INFO.storeName} website preview for adults 21 and over in Ridgewood, New York. Online sales are disabled.`,
  robots: { index: false, follow: false },
  icons: {
    icon: '/metro-greenhouse.svg',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-[var(--color-brass)] focus:px-4 focus:py-3 focus:text-sm focus:text-[var(--color-obsidian)]"
        >
          Skip to main content
        </a>
        <AgeGate />
        <PublicSiteChrome>{children}</PublicSiteChrome>
      </body>
    </html>
  );
}
