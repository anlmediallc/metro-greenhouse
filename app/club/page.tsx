import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, Gift, Sparkles, Star } from 'lucide-react';
import {
  PageHero,
  PageSectionHeading,
  PendingCard,
  PrimaryLink,
  SecondaryLink,
} from '../../components/pages/PageSections';

export const metadata: Metadata = {
  title: 'Cigar Club',
  description: 'Cigar Club preview. Membership is not yet available.',
};

export default function CigarClubPage() {
  return (
    <>
      <PageHero
        eyebrow="MEMBERSHIP · PREVIEW"
        title={<>The Metro Greenhouse <em className="text-[var(--color-brass)]">Cigar Club</em></>}
        description="A club experience is part of the design concept. Benefits, eligibility and signup have not been confirmed and are not available yet."
        imageNote="Photography coming soon."
        actions={
          <>
            <PrimaryLink href="/events">VIEW EVENTS</PrimaryLink>
            <SecondaryLink href="/catalog">BROWSE THE CATALOG</SecondaryLink>
          </>
        }
      />

      <section className="bg-[var(--color-obsidian)] py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-20">
          <div>
            <PageSectionHeading eyebrow="MEMBER BENEFITS" description="These are the areas the club concept may cover. None are confirmed.">
              What a club <em className="text-[var(--color-brass)]">could offer</em>
            </PageSectionHeading>
            <div className="grid gap-3 sm:grid-cols-2">
              <PendingCard icon={<Sparkles size={20} />} label="Early access to arrivals" note="BENEFIT NOT CONFIRMED" />
              <PendingCard icon={<CalendarDays size={20} />} label="Event invitations" note="BENEFIT NOT CONFIRMED" />
              <PendingCard icon={<Star size={20} />} label="Staff recommendations" note="BENEFIT NOT CONFIRMED" />
              <PendingCard icon={<Gift size={20} />} label="Membership terms and cost" note="TERMS NOT CONFIRMED" />
            </div>
          </div>

          <div className="self-start border border-[var(--color-border)] bg-[var(--color-elevated)] p-6 sm:p-8" id="club-signup-status">
            <p className="mb-3 text-xs tracking-[0.16em] text-[var(--color-brass)]">SIGNUP NOT AVAILABLE</p>
            <h2 className="mb-4 text-3xl font-light text-[var(--color-ivory)]" style={{ fontFamily: 'var(--font-display)' }}>
              Join the club — <em className="text-[var(--color-brass)]">coming later</em>
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-muted)]">
              Membership registration is not connected to a backend, so no information is collected on this page. A signup process will be added after the program has been verified and approved.
            </p>
            <p className="mt-6 text-sm text-[var(--color-muted)]">
              In the meantime, you can browse the <Link className="text-[var(--color-brass)] hover:text-[var(--color-brass-hover)]" href="/catalog">catalog</Link> or see upcoming <Link className="text-[var(--color-brass)] hover:text-[var(--color-brass-hover)]" href="/events">events</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
