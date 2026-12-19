'use client';

import { useState } from 'react';
import { METRO_BUSINESS_INFO } from '../../data/metroGreenhouseBusiness';
import styles from './Phase9APreview.module.css';

const navItems = [
  { label: 'Home', href: '#preview-home' },
  { label: 'Collection', href: '#preview-catalog' },
  { label: 'Product detail', href: '#preview-product' },
  { label: 'Visit information', href: '#preview-business' },
];

const placeholderProducts = ['First listing slot', 'Second listing slot', 'Third listing slot'];

function ProductPlaceholder({ label }: { label: string }) {
  return (
    <article className={styles.placeholderCard}>
      <div className={styles.cardImage}>Approved product photography pending</div>
      <div className={styles.cardBody}>
        <span className={styles.eyebrow}>Layout placeholder</span>
        <h3>{label}</h3>
        <p>Product name, description, brand, and attributes await approved catalog content.</p>
        <a className={styles.cardLink} href="#preview-product">
          See product detail layout
        </a>
      </div>
    </article>
  );
}

export default function Phase9APreview() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className={styles.preview} data-testid="phase-9a-preview">
      <p className={styles.notice}>LOCAL DESIGN PREVIEW · NOT A LIVE STORE · NO ORDERS OR TRANSACTIONS</p>

      <header className={styles.header}>
        <a className={styles.wordmark} href="#preview-home" aria-label={`${METRO_BUSINESS_INFO.storeName} preview home`}>
          {METRO_BUSINESS_INFO.storeName}
        </a>
        <button
          className={styles.menuButton}
          type="button"
          aria-label={menuOpen ? 'Close preview navigation' : 'Open preview navigation'}
          aria-expanded={menuOpen}
          aria-controls="phase-9a-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
        </button>
        <nav
          id="phase-9a-navigation"
          aria-label="Prototype navigation"
          className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}
        >
          {navItems.map(({ label, href }) => (
            <a key={href} className={styles.navLink} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
      </header>

      <section id="preview-home" className={styles.hero} aria-labelledby="phase-9a-title">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{METRO_BUSINESS_INFO.storeName} · Design preview</p>
            <h1 id="phase-9a-title" className={styles.heading}>
              A more considered way to explore <em>the collection.</em>
            </h1>
            <p className={styles.intro}>
              A clean, spacious concept for exploring product categories and reviewing proposed premises information.
            </p>
            <div className={styles.actions}>
              <a className={styles.primaryLink} href="#preview-catalog">Explore the collection</a>
              <a className={styles.secondaryLink} href="#preview-business">Visit information</a>
            </div>
          </div>
          <div className={styles.photoPlaceholder} role="img" aria-label="Approved store photography has not been supplied">
            <span>Store and product photography pending approval</span>
          </div>
        </div>
      </section>

      <section className={styles.facts} aria-label="Preview content status">
        {[
          ['Product details', 'Awaiting verification'],
          ['Store information', 'Proposed address · OCM verification pending'],
          ['Photography', 'Awaiting approval'],
          ['Catalog data', 'Preview placeholders only'],
        ].map(([label, value]) => (
          <div className={styles.fact} key={label}>
            <span className={styles.factLabel}>{label}</span>
            <span className={styles.factValue}>{value}</span>
          </div>
        ))}
      </section>

      <section className={styles.section} aria-labelledby="phase-9a-categories-title">
        <div className={styles.sectionInner}>
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.eyebrow}>Browse by interest</p>
              <h2 id="phase-9a-categories-title" className={styles.heading}>
                Find a place to <em>begin.</em>
              </h2>
              <p className={styles.sectionIntro}>
                Category links are shown as a layout preview. Final selection and product information must come from verified catalog data.
              </p>
            </div>
          </div>
          <div className={styles.categoryGrid}>
            {['Browse by brand', 'Explore by strength', 'See new arrivals'].map((label) => (
              <a className={styles.categoryCard} href="#preview-catalog" key={label}>
                <strong>{label}</strong>
                <span>Preview →</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="preview-catalog" className={`${styles.section} ${styles.mutedSection}`} aria-labelledby="phase-9a-catalog-title">
        <div className={styles.sectionInner}>
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.eyebrow}>Catalog layout preview</p>
              <h2 id="phase-9a-catalog-title" className={styles.heading}>
                The <em>collection.</em>
              </h2>
              <p className={styles.sectionIntro}>
                Non-transactional placeholders only. No live inventory, prices, or purchasable products are shown.
              </p>
            </div>
            <span className={styles.previewLabel}>Not connected to catalog data</span>
          </div>

          <div className={styles.catalogPanel}>
            <aside className={styles.filters} aria-label="Catalog filter layout preview">
              <h3>Browse filters</h3>
              <span className={styles.filterItem}>Brand · preview only</span>
              <span className={styles.filterItem}>Strength · preview only</span>
              <span className={styles.filterItem}>Origin · preview only</span>
            </aside>
            <div>
              <div className={styles.searchPreview} role="note">
                <span>Search field layout preview</span>
                <small>Not functional</small>
              </div>
              <div className={styles.cardGrid} style={{ marginTop: '1rem' }}>
                {placeholderProducts.map((label) => <ProductPlaceholder key={label} label={label} />)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="preview-product" className={styles.section} aria-labelledby="phase-9a-product-title">
        <div className={styles.sectionInner}>
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.eyebrow}>Product detail layout preview</p>
              <h2 id="phase-9a-product-title" className={styles.heading}>
                Clear details, <em>considered layout.</em>
              </h2>
              <p className={styles.sectionIntro}>
                This is a structure preview, not a real product listing. All content remains subject to verification.
              </p>
            </div>
            <span className={styles.previewLabel}>No ordering functionality</span>
          </div>
          <div className={styles.detailLayout}>
            <div className={styles.detailImage} role="img" aria-label="Approved product photography has not been supplied">
              Product image placeholder · photography pending approval
            </div>
            <div className={styles.detailInfo}>
              <p className={styles.eyebrow}>Product information pending</p>
              <h3 className={styles.heading}>Product name awaiting approval</h3>
              <p>Approved description and product details will appear here when available.</p>
              <dl className={styles.specList}>
                {['Brand', 'Origin', 'Strength', 'Size'].map((label) => (
                  <div className={styles.specRow} key={label}>
                    <dt>{label}</dt>
                    <dd>Awaiting verified data</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section id="preview-business" className={styles.section} aria-labelledby="phase-9a-business-title">
        <div className={styles.sectionInner}>
          <div className={styles.businessInfo}>
            <div>
              <p className={styles.eyebrow}>Plan a visit</p>
              <h2 id="phase-9a-business-title" className={styles.heading}>
                Business information, <em>when confirmed.</em>
              </h2>
              <p>
                The proposed address below is pending OCM verification. Hours and contact details remain unverified.
              </p>
            </div>
            <ul className={styles.pendingList}>
              <li>{METRO_BUSINESS_INFO.proposedPremises.address}</li>
              <li>Hours · pending verification</li>
              <li>Contact details · pending verification</li>
            </ul>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <a className={styles.wordmark} href="#preview-home">{METRO_BUSINESS_INFO.storeName}</a>
            <p>Local design prototype. Catalog details and operating information remain unverified.</p>
          </div>
          <div>
            <h2>Explore</h2>
            <nav className={styles.footerLinks} aria-label="Prototype footer navigation">
              <a href="#preview-catalog">Collection layout</a>
              <a href="#preview-product">Product detail layout</a>
            </nav>
          </div>
          <div>
            <h2>Visit</h2>
            <p>Proposed premises · pending OCM verification: {METRO_BUSINESS_INFO.proposedPremises.address}. Hours and contact information pending confirmation.</p>
          </div>
          <div>
            <h2>Preview notice</h2>
            <p>No orders, payments, customer submissions, or live inventory are available on this route.</p>
          </div>
        </div>
        <p className={styles.copyright}>Design preview only · No live product claims or transactional actions</p>
      </footer>
    </div>
  );
}
