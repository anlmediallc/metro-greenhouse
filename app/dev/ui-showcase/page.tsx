import { notFound } from 'next/navigation';
import { Button, Input, FormField, FilterChip, SearchInput, Badge, StrengthIndicator, AvailabilityBadge } from '../../../components/ui';
import ProductCard from '../../../components/ui/ProductCard';
import EventCard from '../../../components/ui/EventCard';
import type ProductUI from '../../../types/product';
import type EventUI from '../../../types/event';

export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();

  const sample: ProductUI = {
    id: 'p1',
    slug: 'sample-cig-1',
    brand: 'Metro Greenhouse',
    name: 'Very Long Product Name Example That Should Wrap Gracefully In The Card Layout',
    shortDescription: 'A sample cigar for UI showcase',
    origin: 'Nicaragua',
    strength: 'full',
    size: '6 x 52 Toro',
    priceCents: 1299,
    availability: 'available',
    imageSrc: '/images/sample-1.svg',
    imageAlt: 'Sample cigar',
    isNew: true,
  };

  const sample2: ProductUI = { ...sample, id: 'p2', slug: 'sample-cig-2', name: 'Unavailable Product', availability: 'unavailable', priceCents: undefined };
  const sample3: ProductUI = { ...sample, id: 'p3', slug: 'sample-cig-3', name: 'Call for Price Product', callForPrice: true, availability: 'call', priceCents: undefined };

  const ev: EventUI = {
    id: 'e1',
    slug: 'tasting-1',
    title: 'Cigar Tasting Night',
    dateISO: '2026-09-01',
    time: '7:00 PM',
    shortDescription: 'An evening of fine smoke and conversation',
    location: 'Metro Greenhouse',
    capacityLabel: '12 spots left',
    age21plus: true,
  };

  const ev2: EventUI = { ...ev, id: 'e2', slug: 'past-event', title: 'Past Event', isPast: true, capacityLabel: 'Event passed' };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl mb-4">UI Showcase (Dev Only) — Sample UI Data</h1>
      <p className="text-sm text-[var(--color-muted)] mb-4">These examples use sample UI data only for component demonstration.</p>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Buttons</h2>
        <div className="flex gap-3">
          <Button variant="brass">Primary Gold</Button>
          <Button variant="burgundy">Forest with red accent</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
        </div>
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Inputs & FormField</h2>
        <FormField id="email" label="Email" hint="We will not share your email">
          <Input id="email" type="email" placeholder="you@example.com" />
        </FormField>
        <div className="mt-4">
          <SearchInput label="Search catalog" placeholder="Search cigars, brands or notes" />
        </div>
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Badges</h2>
        <div className="flex gap-2 items-center">
          <Badge>Default</Badge>
          <Badge variant="brand">Brand</Badge>
          <Badge variant="success">Success</Badge>
          <Badge variant="warning">Warning</Badge>
          <Badge variant="error">Error</Badge>
          <Badge variant="muted">Muted</Badge>
          <Badge variant="outline">Outline</Badge>
        </div>
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Filter Chips</h2>
        <div className="flex gap-2 items-center">
          <FilterChip label="Mild" selected onToggle={() => {}} removable onRemove={() => {}} />
          <FilterChip label="Medium" onToggle={() => {}} />
          <FilterChip label="Full" onToggle={() => {}} />
        </div>
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Strength</h2>
        <StrengthIndicator strength="medium-full" label="Strength" />
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Availability</h2>
        <div className="flex gap-4">
          <AvailabilityBadge availability="available" />
          <AvailabilityBadge availability="limited" />
          <AvailabilityBadge availability="call" />
          <AvailabilityBadge availability="unavailable" />
        </div>
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Product Cards — Sample UI data</h2>
        <p className="text-xs text-[var(--color-muted)] mb-2">Sample UI data — not live inventory</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ProductCard product={sample} variant="standard" onRequestHold={() => {}} phoneHref="tel:+13472234589" />
          <ProductCard product={sample} variant="featured" onRequestHold={() => {}} />
          <ProductCard product={sample2} variant="compact" onRequestHold={() => {}} />
          <ProductCard product={sample3} variant="horizontal" onRequestHold={() => {}} />
        </div>
      </section>

      <section className="mb-6">
        <h2 className="font-medium mb-2">Event Cards — Sample UI data</h2>
        <p className="text-xs text-[var(--color-muted)] mb-2">Sample UI data — not confirmed events</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <EventCard event={ev} variant="standard" onRSVP={() => {}} />
          <EventCard event={ev2} variant="past" onRSVP={() => {}} />
          <EventCard event={ev} variant="featured" onRSVP={() => {}} />
        </div>
      </section>
    </div>
  );
}
