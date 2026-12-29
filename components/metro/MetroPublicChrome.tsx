'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Menu, X } from 'lucide-react';
import {
  METRO_DIRECTIONS_URL,
  METRO_PREVIEW_ADDRESS,
} from '../../data/metroGreenhousePreview';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';
import styles from './MetroSite.module.css';
import MetroLogo from '../MetroLogo';

const navigation = [
  ['Shop / Menu', '/menu'],
  ['About us', '/about'],
  ['FAQs', '/faqs'],
];

const footerLinks = [
  ['Home', '/'],
  ['Shop / Menu', '/menu'],
  ['About us', '/about'],
  ['Contact / Location', '/contact'],
  ['FAQs', '/faqs'],
  ['Compliance status', '/compliance'],
  ['Responsible use', '/responsible-use'],
  ['Privacy policy', '/privacy'],
  ['Terms', '/terms'],
  ['Cancellation / returns', '/returns'],
];

const requiredWarning =
  'For use only by persons 21 years of age and older. Keep out of reach of children and pets. If someone accidentally consumes cannabis, contact the Poison Center. Consume responsibly.';

const rotatingWarnings = [
  'Cannabis can be addictive.',
  'Cannabis can impair concentration and coordination. Do not operate a vehicle or machinery under the influence of cannabis.',
  'There may be health risks associated with consumption of this product.',
  'Cannabis is not recommended for use by persons who are pregnant or nursing.',
];

function warningIndex(pathname: string, now: number): number {
  const day = Math.floor(now / 86_400_000);
  const routeOffset = Array.from(pathname).reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return (day + routeOffset) % rotatingWarnings.length;
}

export function MetroHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main navigation">
        <Link href="/" className={styles.wordmark} aria-label={`${METRO_BUSINESS_INFO.storeName} home`}>
          <MetroLogo variant="compact" priority />
        </Link>
        <div className={styles.links}>
          {navigation.map(([label, href]) => (
            <Link key={href} href={href} className={styles.link} aria-current={pathname === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </div>
        <Link href="/contact" className={styles.visitLink}>
          <MapPin size={18} aria-hidden="true" /> Visit us
        </Link>
        <button
          type="button"
          className={styles.menuButton}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="metro-mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
      </nav>
      {menuOpen && (
        <nav id="metro-mobile-navigation" className={styles.mobileNav} aria-label="Mobile navigation">
          {footerLinks.map(([label, href]) => (
            <Link key={href} href={href} className={styles.link} onClick={() => setMenuOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function MetroWarnings() {
  const pathname = usePathname() ?? '/';
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const updateWarning = () => setIndex(warningIndex(pathname, Date.now()));
    updateWarning();
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % rotatingWarnings.length),
      8_000,
    );
    return () => window.clearInterval(timer);
  }, [pathname]);

  return (
    <aside className={styles.warnings} aria-label="New York cannabis warning and support information">
      <div className={styles.warningBox}>
        <p><strong>{requiredWarning}</strong></p>
        <p>{rotatingWarnings[index]}</p>
      </div>
      <p className={styles.licensePending}>
        Preview only · Client-provided legal entity unverified · Proposed premises pending OCM verification · License status and number not verified
      </p>
      <section className={styles.hopeLine} aria-labelledby="metro-hopeline-title">
        <h2 id="metro-hopeline-title">New York State HOPEline</h2>
        <p>Substance-use support</p>
        <div className={styles.hopeLinks}>
          <a href="tel:+18778467369">Call: 1-877-846-7369</a>
          <a href="sms:467369">Text: HOPENY to 467369</a>
          <a href="https://oasas.ny.gov/hopeline">oasas.ny.gov/hopeline</a>
        </div>
      </section>
    </aside>
  );
}

export function MetroFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div>
          <Link href="/" className={`${styles.wordmark} ${styles.footerWordmark}`}>
            <MetroLogo variant="full" />
          </Link>
          <p>Proposed premises · {METRO_BUSINESS_INFO.proposedPremises.verificationStatus}</p>
          <address className={styles.address}>
            <a href={METRO_DIRECTIONS_URL}>
              {METRO_PREVIEW_ADDRESS}
            </a>
          </address>
          <p>Client-provided legal entity: {METRO_BUSINESS_INFO.legalEntity.name} · Unverified.</p>
          <p>OCM license status and number not verified.</p>
        </div>
        <div>
          <h2>Explore {METRO_BUSINESS_INFO.storeName}</h2>
          <nav className={styles.footerLinks} aria-label="Footer navigation">
            {footerLinks.map(([label, href]) => (
              <Link key={href} href={href} className={styles.footerLink}>{label}</Link>
            ))}
          </nav>
        </div>
        <div>
          <h2>Preview notice</h2>
          <p>Sample catalog information is not live inventory or an offer for sale. Ordering and payments are disabled.</p>
          <p>For adults 21 and older. Shop responsibly.</p>
        </div>
      </div>
      <p className={styles.copyright}>© {new Date().getFullYear()} {METRO_BUSINESS_INFO.storeName} · Preview content and draft policies pending approval</p>
    </footer>
  );
}
