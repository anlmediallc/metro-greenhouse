import type { Metadata } from 'next';
import { Droplets, Package, Star, Thermometer } from 'lucide-react';
import CatalogProductCard from '../../components/catalog/CatalogProductCard';
import {
  PageHero,
  PageSectionHeading,
  PendingCard,
  PrimaryLink,
  SecondaryLink,
} from '../../components/pages/PageSections';
import { getPublishedProducts } from '../../lib/services/publishedContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'The Walk-In Humidor',
  description: 'The Metro Greenhouse walk-in humidor. Store details are being confirmed.',
};

const STAFF_PICK_LIMIT = 4;

export default async function HumidorPage() {
  const productsResult = await getPublishedProducts();
  const picks = productsResult.success
    ? productsResult.data.filter((product) => product.staffPick).slice(0, STAFF_PICK_LIMIT)
    : [];

  return (
    <>
      <PageHero
        tall
        eyebrow="METRO GREENHOUSE · THE WALK-IN"
        title={<>Step inside <em className="text-[var(--color-brass)]">the humidor</em></>}
        description="A walk-in humidor presented as a place to browse, ask questions and find a cigar that suits the moment. Store details are still being confirmed."
        imageNote="Store photography coming soon."
        actions={
          <>
            <PrimaryLink href="/catalog">EXPLORE THE COLLECTION</PrimaryLink>
            <SecondaryLink href="/visit">VISIT INFORMATION</SecondaryLink>
          </>
        }
      />

      <section className="border-b border-[var(--color-border)] bg-[var(--color-elevated)]" aria-label="Humidor details">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-px px-5 py-8 sm:px-8 lg:grid-cols-4 lg:px-20">
          <PendingCard icon={<Thermometer size={20} />} label="Storage temperature" />
          <PendingCard icon={<Droplets size={20} />} label="Relative humidity" />
          <PendingCard icon={<Package size={20} />} label="Brands in stock" />
          <PendingCard icon={<Star size={20} />} label="Selection size" />
        </div>
      </section>

      <section className="bg-[var(--color-obsidian)] py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-20">
          <div>
            <PageSectionHeading eyebrow="THE STORY" description="The history of the humidor, its construction and its storage conditions have not been provided yet. This page will be completed once the details are confirmed.">
              A room built for <em className="text-[var(--color-brass)]">unhurried browsing</em>
            </PageSectionHeading>
            <p className="inline-flex border border-[var(--color-border)] px-4 py-3 text-[10px] tracking-[0.14em] text-[var(--color-muted)]">
              STORE DETAILS PENDING VERIFICATION
            </p>
          </div>
          <div className="relative min-h-[320px] overflow-hidden border border-[var(--color-border)] bg-[linear-gradient(135deg,#34251e,#191919_55%,#5a3825)] sm:min-h-[440px]">
            <p className="absolute bottom-5 left-5 border border-white/20 bg-black/70 px-3 py-2 text-[9px] tracking-[0.12em] text-[var(--color-ivory)]">
              STORE PHOTOGRAPHY COMING SOON
            </p>
          </div>
        </div>
      </section>

      <section id="staff-selections" className="border-y border-[var(--color-border)] bg-[var(--color-charcoal)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
          <PageSectionHeading eyebrow="STAFF SELECTIONS" description="Published products marked as staff picks.">
            Worth <em className="text-[var(--color-brass)]">a closer look</em>
          </PageSectionHeading>
          {!productsResult.success ? (
            <p role="status" className="text-sm text-[var(--color-muted)]">{productsResult.message}</p>
          ) : picks.length === 0 ? (
            <p role="status" className="text-sm text-[var(--color-muted)]">No staff selections are currently published.</p>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {picks.map((product) => (
                <CatalogProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-[var(--color-obsidian)] py-20 sm:py-24">
        <div className="mx-auto max-w-2xl px-5 text-center">
          <PageSectionHeading eyebrow="PLAN YOUR VISIT">
            Come in <em className="text-[var(--color-brass)]">and look around</em>
          </PageSectionHeading>
          <div className="flex flex-wrap justify-center gap-3">
            <PrimaryLink href="/visit">VISIT INFORMATION</PrimaryLink>
            <SecondaryLink href="/catalog">BROWSE THE CATALOG</SecondaryLink>
          </div>
        </div>
      </section>
    </>
  );
}
