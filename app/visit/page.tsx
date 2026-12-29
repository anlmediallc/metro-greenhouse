import type { Metadata } from 'next';
import { Clock3, MapPin, Phone, Train } from 'lucide-react';
import {
  PageHero,
  PageSectionHeading,
  PendingCard,
  PrimaryLink,
  SecondaryLink,
} from '../../components/pages/PageSections';

export const metadata: Metadata = {
  title: 'Visit Us',
  description: 'Visit information for Metro Greenhouse. Address and hours are being confirmed.',
};

const VISIT_FAQS: { q: string; a: string }[] = [
  {
    q: 'What ID is required to purchase tobacco?',
    a: 'Tobacco sales are restricted to adults aged 21 or older. Please bring a valid government-issued photo ID.',
  },
  {
    q: 'Can I ask for a cigar to be held?',
    a: 'Where available, product pages include a hold request form. Availability and pickup terms will be confirmed by the store.',
  },
  { q: 'What are the opening hours?', a: 'Hours have not been confirmed yet and will appear on this page when they are.' },
  { q: 'Where is the store?', a: 'The verified address and directions will appear on this page once confirmed.' },
  { q: 'Do you ship, or allow sampling on site?', a: 'These policies have not been confirmed yet.' },
];

export default function VisitPage() {
  return (
    <>
      <PageHero
        eyebrow="VISIT INFORMATION"
        title={<>We look forward to <em className="text-[var(--color-brass)]">welcoming you</em></>}
        description="The verified address, hours, directions and phone number will appear here once confirmed."
        imageNote="Store photography coming soon."
        actions={
          <>
            <PrimaryLink href="/catalog">BROWSE THE CATALOG</PrimaryLink>
            <SecondaryLink href="/humidor">THE HUMIDOR</SecondaryLink>
          </>
        }
      />

      <section className="border-b border-[var(--color-border)] bg-[var(--color-elevated)]" aria-label="Store details">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-px px-5 py-8 sm:grid-cols-3 sm:px-8 lg:px-20">
          <PendingCard icon={<MapPin size={20} />} label="Address" />
          <PendingCard icon={<Clock3 size={20} />} label="Opening hours" />
          <PendingCard icon={<Phone size={20} />} label="Phone" />
        </div>
      </section>

      <section className="border-b border-[var(--color-border)] bg-[var(--color-charcoal)] py-20">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
          <PageSectionHeading eyebrow="GETTING HERE" description="Transit, parking and directions will be added after the location is verified.">
            Find <em className="text-[var(--color-brass)]">the store</em>
          </PageSectionHeading>
          <div className="grid gap-3 sm:grid-cols-3">
            <PendingCard icon={<Train size={20} />} label="Public transit" />
            <PendingCard icon={<MapPin size={20} />} label="Parking" />
            <PendingCard icon={<MapPin size={20} />} label="Directions" />
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-obsidian)] py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <PageSectionHeading eyebrow="COMMON QUESTIONS">
            Before <em className="text-[var(--color-brass)]">you visit</em>
          </PageSectionHeading>
          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {VISIT_FAQS.map(({ q, a }) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base text-[var(--color-ivory)] marker:content-none">
                  {q}
                  <span aria-hidden="true" className="text-[var(--color-brass)] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
