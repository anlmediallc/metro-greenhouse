'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { MetroFooter, MetroHeader, MetroWarnings } from './metro/MetroPublicChrome';
import metroStyles from './metro/MetroSite.module.css';
import { METRO_BUSINESS_INFO } from '../data/metroGreenhouseBusiness';

const PREVIEW_PATH = '/design-preview/phase-9a';
const ADMIN_PATH = '/admin';
const DEV_PATH = '/dev';

export default function PublicSiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDesignPreview = pathname === PREVIEW_PATH || pathname?.startsWith(`${PREVIEW_PATH}/`);
  const isAdminRoute = pathname === ADMIN_PATH || pathname?.startsWith(`${ADMIN_PATH}/`);
  const isDevRoute = pathname === DEV_PATH || pathname?.startsWith(`${DEV_PATH}/`);

  if (isAdminRoute) {
    return <div id="main-content" tabIndex={-1} className="min-h-[60vh] focus:outline-none">{children}</div>;
  }

  if (process.env.NODE_ENV !== 'production' && (isDesignPreview || isDevRoute)) {
    return <main id="main-content" tabIndex={-1} className="min-h-[60vh] focus:outline-none">{children}</main>;
  }

  return (
    <div className={metroStyles.site}>
      <p className={metroStyles.notice}>{METRO_BUSINESS_INFO.storeName} · RIDGEWOOD, NY · FOR ADULTS 21 AND OLDER</p>
      <MetroHeader />
      <MetroWarnings />
      <main id="main-content" tabIndex={-1} className="min-h-[60vh] focus:outline-none">{children}</main>
      <MetroFooter />
    </div>
  );
}
