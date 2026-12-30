'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  formatMetroPreviewPrice,
  METRO_CATEGORIES,
  METRO_DIRECTIONS_URL,
  METRO_PREVIEW_ADDRESS,
  METRO_PREVIEW_PRODUCTS,
  type MetroPreviewProduct,
} from '../../data/metroGreenhousePreview';
import { METRO_BUSINESS_INFO, METRO_BUSINESS_SOURCES } from '../../data/metroGreenhouseBusiness';
import styles from './MetroSite.module.css';

function Section({
  id,
  label,
  title,
  description,
  dark = false,
  children,
}: {
  id?: string;
  label: string;
  title: string;
  description?: string;
  dark?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`${styles.section} ${dark ? styles.sectionDark : ''}`}>
      <div className={styles.sectionInner}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>{label}</p>
          <h2 className={styles.sectionTitle}>{title}</h2>
          {description && <p className={styles.sectionText}>{description}</p>}
        </header>
        {children}
      </div>
    </section>
  );
}

function PriceExample({ product }: { product: MetroPreviewProduct }) {
  return (
    <>
      <dl className={styles.priceGrid}>
        <div>
          <dt>Before tax · sample</dt>
          <dd>{formatMetroPreviewPrice(product.priceBeforeTaxCents)}</dd>
        </div>
        <div>
          <dt>Total including tax · sample</dt>
          <dd>{formatMetroPreviewPrice(product.priceWithTaxCents)}</dd>
        </div>
      </dl>
      <p className={styles.samplePriceNote}>
        Illustrative sample figures only. Not a live price, tax quote, or calculation. No tax assumptions are used for sales.
      </p>
    </>
  );
}

function ProductPlaceholder({ product }: { product: MetroPreviewProduct }) {
  return (
    <article className={styles.productCard}>
      {product.imagePath ? (
        <Image
          className={styles.productImagePhoto}
          src={product.imagePath}
          alt={`Illustrative photo for sample ${product.category.toLowerCase()} catalog item`}
          width={800}
          height={600}
        />
      ) : (
        <div className={styles.productImage} role="img" aria-label="Illustration of a plain storage jar">
          Illustration of a plain storage jar
        </div>
      )}
      <span className={styles.sampleLabel}>Sample · Not for sale</span>
      <h2 className={styles.cardTitle}>{product.name}</h2>
      <p className={styles.cardText}>{product.brand} · {product.category} · {product.size}</p>
      <p className={styles.cardText}>THC: {product.thc} · CBD: {product.cbd}</p>
      <p className={styles.cardText}>Availability: not for sale</p>
      <PriceExample product={product} />
      <Link href={`/product/${product.slug}`} className={styles.button}>View sample details</Link>
    </article>
  );
}

export function MetroHomePage() {
  return (
    <div className={styles.site}>
      <section className={styles.hero} aria-labelledby="metro-home-title">
        <div className={styles.heroInner}>
          <p className={styles.heroLabel}>Ridgewood, New York</p>
          <h1 id="metro-home-title" className={styles.heroTitle}>
            Cannabis close <span className={styles.accent}>to home.</span>
          </h1>
          <p className={styles.lead}>
            Explore the {METRO_BUSINESS_INFO.storeName} menu preview. Online sales are not available on this site.
          </p>
          <div className={styles.actions}>
            <Link className={styles.button} href="/menu">Browse sample menu</Link>
            <Link className={styles.outlineButton} href="/contact">Visit us</Link>
          </div>
          <p className={styles.sampleLabel}>Proposed premises · pending OCM verification</p>
          <a className={styles.heroAddress} href={METRO_DIRECTIONS_URL}>
            <span aria-hidden="true">⌖</span> {METRO_PREVIEW_ADDRESS}
          </a>
        </div>
      </section>

      <Section
        id="how-to-shop"
        label="How to shop"
        title={`at ${METRO_BUSINESS_INFO.storeName}`}
        description="Preview the information layout. This site does not accept orders."
      >
        <ol className={styles.steps}>
          {[
            ['Browse products', 'See where verified product details and availability can appear.'],
            ['Review the details', 'Live prices and applicable taxes must come from an approved retail system.'],
            ['Bring valid ID', 'Age and ID requirements will be confirmed before any service launches.'],
          ].map(([title, text], index) => (
            <li className={styles.step} key={title}>
              <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
              <h3 className={styles.cardTitle}>{title}</h3>
              <p className={styles.cardText}>{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        id="categories"
        label="Explore"
        title="product categories"
        description="Category links are examples only. No live products or inventory are represented."
        dark
      >
        <div className={styles.categoryGrid}>
          {METRO_CATEGORIES.map((category) => (
            <Link className={styles.categoryCard} href={`/menu?category=${encodeURIComponent(category)}`} key={category}>
              <Image
                className={styles.categoryPhoto}
                src={`/dutchie/category-${category.toLowerCase().replace(' ', '-')}.webp`}
                alt={category}
                width={400}
                height={280}
              />
              <strong>{category}</strong>
            </Link>
          ))}
        </div>
      </Section>

      <Section
        id="about"
        label="About us"
        title={METRO_BUSINESS_INFO.storeName}
        description="An adult-use dispensary website preview for the proposed Ridgewood premises. Business, license, and service details are subject to verification."
      >
        <div className={styles.featureGrid}>
          {[
            ['Check the label', 'Review the product label and approved product details before making a decision.'],
            ['Check current information', 'This sample catalog is not live inventory. Current product information is not connected.'],
            ['Ask before you decide', 'For product questions, seek information from appropriately qualified dispensary staff.'],
          ].map(([title, text]) => (
            <article className={styles.featureCard} key={title}>
              <h3 className={styles.cardTitle}>{title}</h3>
              <p className={styles.cardText}>{text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="questions" label="Good to know" title="Frequently asked questions" dark>
        <MetroFaqList />
      </Section>

      <Section id="visit" label="Contact / Location" title="Find us in Ridgewood">
        <div className={styles.infoGrid}>
          <article className={styles.infoCard}>
            <span className={styles.sampleLabel}>Proposed premises · pending OCM verification</span>
            <h3 className={styles.cardTitle} style={{ marginTop: '1rem' }}>{METRO_BUSINESS_INFO.storeName}</h3>
            <p className={styles.sampleLabel}>Proposed premises · {METRO_BUSINESS_INFO.proposedPremises.verificationStatus}</p>
            <address className={styles.address}>{METRO_PREVIEW_ADDRESS}</address>
            <p className={styles.cardText}>Hours, phone, email, and social links are pending confirmation.</p>
            <a className={styles.button} href={METRO_DIRECTIONS_URL}>Get directions</a>
          </article>
          <article className={styles.infoCard}>
            <span className={styles.sampleLabel}>Preview status</span>
            <h3 className={styles.cardTitle} style={{ marginTop: '1rem' }}>No live menu or ordering</h3>
            <p className={styles.cardText}>Sample products, prices, and draft policies are not live offerings.</p>
            <Link className={styles.outlineButton} href="/responsible-use">Responsible use</Link>
          </article>
        </div>
      </Section>
    </div>
  );
}

export function MetroMenuPage({ initialCategory = 'All' }: { initialCategory?: string }) {
  const router = useRouter();
  const validCategory = METRO_CATEGORIES.some((category) => category === initialCategory) ||
    initialCategory === 'Accessory';
  const selectedCategory = initialCategory === 'All' || validCategory ? initialCategory : 'All';
  const products = selectedCategory === 'All'
    ? METRO_PREVIEW_PRODUCTS
    : METRO_PREVIEW_PRODUCTS.filter((product) => product.category === selectedCategory);
  const emptyMessage = selectedCategory === 'Edibles'
    ? 'No sample edibles are listed in this preview.'
    : selectedCategory === 'All'
      ? 'No sample products are listed in this preview.'
      : `No sample ${selectedCategory.toLowerCase()} are listed in this preview.`;

  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Sales disabled · Sample catalog</p>
          <h1 className={styles.sectionTitle}>Shop / Menu</h1>
          <p className={styles.sectionText}>
            These examples show a possible menu layout. They are not live inventory, quotes, verified prices, or offers for sale.
          </p>
          <span className={styles.sampleLabel}>Sample products and sample prices · Not for sale</span>
        </header>
        <div className={styles.filterRow}>
          <label htmlFor="sample-category">Category</label>
          <select
            id="sample-category"
            className={styles.categorySelect}
            value={selectedCategory}
            onChange={(event) => {
              const nextCategory = event.target.value;
              router.push(nextCategory === 'All' ? '/menu' : `/menu?category=${encodeURIComponent(nextCategory)}`);
            }}
          >
            {['All', ...METRO_CATEGORIES, 'Accessory'].map((category) => <option key={category}>{category}</option>)}
          </select>
        </div>
        {selectedCategory !== 'All' && (
          <p className={styles.selectedCategory} aria-live="polite">
            Showing: {selectedCategory}
          </p>
        )}
        {products.length > 0 ? (
          <div className={styles.catalogGrid}>
            {products.map((product) => <ProductPlaceholder key={product.slug} product={product} />)}
          </div>
        ) : (
          <div className={styles.emptyState} role="status">
            <p>{emptyMessage}</p>
            <Link className={styles.outlineButton} href="/menu">View all sample products</Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function MetroProductDetailPage({ product }: { product: MetroPreviewProduct }) {
  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <Link className={styles.link} href="/menu">← Back to sample menu</Link>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Sample product · Not for sale</p>
          <h1 className={styles.sectionTitle}>{product.name}</h1>
          <p className={styles.sectionText}>All details below are illustrative placeholders awaiting verification.</p>
        </header>
        <article className={styles.detailGrid}>
          {product.imagePath ? (
            <Image
              className={styles.detailProductPhoto}
              src={product.imagePath}
              alt={`Illustrative photo for sample ${product.category.toLowerCase()} catalog item`}
              width={800}
              height={600}
            />
          ) : (
            <div className={styles.productImage} role="img" aria-label="Illustration of a plain storage jar">
              Illustration of a plain storage jar
            </div>
          )}
          <div className={styles.detailPanel}>
            <span className={styles.sampleLabel}>Sample · Not for sale</span>
            <h2 className={styles.cardTitle} style={{ marginTop: '1rem' }}>{product.name}</h2>
            <p className={styles.cardText}>{product.brand} · {product.category} · {product.size}</p>
            <dl className={styles.detailFacts}>
              <div><dt>THC</dt><dd>{product.thc}</dd></div>
              <div><dt>CBD</dt><dd>{product.cbd}</dd></div>
            </dl>
            <p className={styles.cardText}>Availability: not for sale</p>
            <PriceExample product={product} />
            <p className={styles.samplePriceNote}>
              No inventory, order, or tax calculation is connected. Sample amounts must never be used for live sales.
            </p>
            <Link className={styles.button} href="/checkout">View checkout preview</Link>
          </div>
        </article>
      </div>
    </div>
  );
}

export function MetroCheckoutPreview() {
  return <CheckoutPreview />;
}

function MetroFaqList() {
  const questions = [
    ['Can I order online now?', 'No. Online sales and payments are disabled. Sample products and prices do not represent live inventory or verified prices.'],
    ['What should I bring?', 'Age and valid-ID requirements must be confirmed for any service before launch. The checkout preview includes an ID notice for review.'],
    ['Do you offer delivery or shipping?', 'This preview does not support delivery or shipping. Business policy and service availability are pending confirmation.'],
    ['Are these product photos a live menu?', 'No live product photography has been supplied. All imagery is represented by placeholders.'],
  ];

  return (
    <div className={styles.faqGrid}>
      {questions.map(([question, answer]) => (
        <details className={styles.faqItem} key={question}>
          <summary>{question}<span aria-hidden="true">＋</span></summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

export function MetroInfoPage({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>{label}</p>
          <h1 className={styles.sectionTitle}>{title}</h1>
        </header>
        <div className={styles.policyCard}>{children}</div>
      </div>
    </div>
  );
}

export function MetroFaqPage() {
  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Good to know</p>
          <h1 className={styles.sectionTitle}>Frequently asked questions</h1>
        </header>
        <MetroFaqList />
      </div>
    </div>
  );
}

export function MetroCompliancePage() {
  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Read-only regulatory assessment</p>
          <h1 className={styles.sectionTitle}>New York compliance status</h1>
          <p className={styles.sectionText}>
            Planning reference only. This is not legal advice and does not establish that {METRO_BUSINESS_INFO.storeName} is licensed or ready to commence operations.
          </p>
        </header>
        <article className={styles.policyCard}>
          <h2 className={styles.cardTitle}>Client-provided business information and OCM verification</h2>
          <p><strong>Store name:</strong> {METRO_BUSINESS_INFO.storeName} (client-provided).</p>
          <p>
            <strong>Legal identity:</strong> {METRO_BUSINESS_INFO.legalDisplayName}. Entity type: {METRO_BUSINESS_INFO.legalEntity.entityType}. Source: {METRO_BUSINESS_INFO.legalEntity.source}. Filing receipt is not an OCM license certificate.
          </p>
          <p>
            <strong>Proposed premises:</strong> {METRO_PREVIEW_ADDRESS}. Status: {METRO_BUSINESS_INFO.proposedPremises.verificationStatus}. This is not represented as a licensed or approved premises.
          </p>
          <p>
            <strong>OCM check on {METRO_BUSINESS_INFO.ocmVerification.checkedOn} (dataset updated {METRO_BUSINESS_INFO.ocmVerification.datasetUpdatedOn}):</strong> {METRO_BUSINESS_INFO.ocmVerification.result} {METRO_BUSINESS_INFO.ocmVerification.details}
          </p>
          <p>{METRO_BUSINESS_INFO.ocmVerification.limitation}</p>
          <p>
            <strong>Queens CB5 notice checked on {METRO_BUSINESS_INFO.communityBoardNotice.checkedOn}:</strong> “{METRO_BUSINESS_INFO.communityBoardNotice.exactAgendaText}.” {METRO_BUSINESS_INFO.communityBoardNotice.result}
          </p>
          <p><strong>License number:</strong> Not verified. <strong>License status:</strong> Not verified.</p>
          <p><strong>Public email, phone, and business hours:</strong> Pending client confirmation.</p>

          <h2 className={styles.cardTitle}>Documentation currently missing</h2>
          <ul>
            <li>OCM verification of the client-approved legal identity, license certificate and number, current status, licensed operator, and licensed premises.</li>
            <li>OCM approval of the proposed premises address, Certificate of Occupancy or equivalent local code approval, site plan, and floor plan.</li>
            <li>Signed Retail Attestation Survey and evidence used to support each readiness requirement.</li>
            <li>Operational Metrc/STS credentials and an integrated inventory/POS system; secure inventory storage and monitored security controls.</li>
            <li>Approved quarantine, remediation, recall, return, disposal, incident-reporting, quality-assurance, and complaint procedures.</li>
            <li>Approved staff training, security, closure, local permit, and delivery records, if applicable.</li>
            <li>Approved outdoor-signage plan and location-specific advertising records.</li>
            <li>Verified product, tax, return, shipping/delivery, privacy, and cancellation policies.</li>
          </ul>

          <h2 className={styles.cardTitle}>Required disclosures and controls to verify</h2>
          <ul>
            <li>All published advertisements must be reviewed for the exact license name and license number, fixed warning, one rotating warning, and conspicuous HOPEline details.</li>
            <li>Printed consumer warnings should use the #FFFF00 bright-yellow box, an allowed legible font, readable contrast, and conspicuous placement.</li>
            <li>Advertising and public-facing content must avoid youth-appealing imagery, consumption depictions, overconsumption, potency promotion, medical/wellness claims, and unapproved product claims.</li>
            <li>Claims, pricing, promotions, models, audience data, and product information require documented licensee review before publication.</li>
            <li>Audience and advertising records must be maintained; a shared website-age gate alone is not proof of compliance for all electronic advertising.</li>
          </ul>

          <h2 className={styles.cardTitle}>Inspection readiness</h2>
          <p>
            OCM may conduct announced or unannounced inspections, including on-site access, desk audits, records/video review, and interviews. OCM guidance requires current premises documentation and operational records to be available on request. {METRO_BUSINESS_INFO.storeName} must not commence inventory intake or retail sales until the applicable documented prerequisites are satisfied.
          </p>

          <h2 className={styles.cardTitle}>Official sources</h2>
          <ul>
            {METRO_BUSINESS_SOURCES.map((source) => (
              <li key={source.url}><a href={source.url}>{source.label}</a></li>
            ))}
            <li><a href="https://cannabis.ny.gov/au-retail-compliance-pack">Adult-Use Retail Compliance Welcome Packet</a></li>
            <li><a href="https://cannabis.ny.gov/part-129-guidance">NY OCM Part 129 Marketing &amp; Advertising Guidance</a></li>
            <li><a href="https://cannabis.ny.gov/adult-use">NY Adult-Use Cannabis and dispensary verification</a></li>
          </ul>
          <p><strong>Status:</strong> Preview only. {METRO_BUSINESS_INFO.legalDisplayName} is identified from the client-approved DOS filing receipt. The proposed address is pending OCM verification. No OCM license number or status has been verified.</p>
        </article>
      </div>
    </div>
  );
}

export function MetroContactPage() {
  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Contact / Location</p>
          <h1 className={styles.sectionTitle}>{METRO_BUSINESS_INFO.storeName} in Ridgewood</h1>
          <p className={styles.sectionText}>The address below is proposed and pending OCM verification. It is not represented as licensed or approved premises.</p>
        </header>
        <article className={styles.policyCard}>
          <h2 className={styles.cardTitle}>Proposed premises</h2>
          <address className={styles.address}>{METRO_PREVIEW_ADDRESS}</address>
          <p>Hours, phone, email, and social links are pending confirmation.</p>
          <a className={styles.button} href={METRO_DIRECTIONS_URL}>Get directions</a>
          <p>Legal identity: {METRO_BUSINESS_INFO.legalDisplayName}</p>
          <p>OCM license status and number not verified.</p>
        </article>
      </div>
    </div>
  );
}

function CheckoutPreview() {
  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>Non-transactional preview</p>
          <h1 className={styles.sectionTitle}>Pickup checkout</h1>
          <p className={styles.sectionText}>
            This page cannot send orders or accept payment. Delivery, shipping, and promotions are disabled.
          </p>
        </header>
        <section className={styles.policyCard} aria-label="Pickup and age confirmation">
          <p><strong>Proposed pickup premises (not OCM-verified):</strong> {METRO_PREVIEW_ADDRESS}</p>
          <p>If pickup is offered at launch, valid government-issued photo ID will be required. Final service and ID policy are pending approval.</p>
          <label className={styles.idConfirmation}>
            <input type="checkbox" />
            <span>I confirm that I am 21 years of age or older.</span>
          </label>
          <p role="status">Age confirmation is shown for preview only. Ordering remains disabled.</p>
          <button type="button" className={styles.disabledButton} disabled>Ordering disabled</button>
        </section>
      </div>
    </div>
  );
}
