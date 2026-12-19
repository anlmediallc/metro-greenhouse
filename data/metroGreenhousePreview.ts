import { METRO_BUSINESS_INFO } from './metroGreenhouseBusiness';

export interface MetroPreviewProduct {
  slug: string;
  name: string;
  brand: string;
  category: 'Flower' | 'Edibles' | 'Pre-Rolls' | 'Concentrates' | 'Vapes' | 'Topicals' | 'Accessory';
  size: string;
  thc: string;
  cbd: string;
  priceBeforeTaxCents: number;
  priceWithTaxCents: number;
  imagePath: string | null;
}

export const METRO_PREVIEW_PRODUCTS: MetroPreviewProduct[] = [
  {
    slug: 'sample-flower',
    name: 'Sample flower',
    brand: 'Example brand',
    category: 'Flower',
    size: '3.5 g',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 4000,
    priceWithTaxCents: 4520,
    imagePath: '/dutchie/category-flower.webp',
  },
  {
    slug: 'sample-edible',
    name: 'Sample edible',
    brand: 'Example brand',
    category: 'Edibles',
    size: '1 sample package',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 3000,
    priceWithTaxCents: 3382,
    imagePath: '/dutchie/category-edibles.webp',
  },
  {
    slug: 'sample-pre-roll',
    name: 'Sample pre-roll',
    brand: 'Example brand',
    category: 'Pre-Rolls',
    size: '1 sample pre-roll',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 1500,
    priceWithTaxCents: 1690,
    imagePath: '/dutchie/category-pre-rolls.webp',
  },
  {
    slug: 'sample-concentrate',
    name: 'Sample concentrate',
    brand: 'Example brand',
    category: 'Concentrates',
    size: '1 sample package',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 5000,
    priceWithTaxCents: 5633,
    imagePath: '/dutchie/category-concentrates.webp',
  },
  {
    slug: 'sample-vape',
    name: 'Sample vape',
    brand: 'Example brand',
    category: 'Vapes',
    size: '1 sample device',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 3500,
    priceWithTaxCents: 3942,
    imagePath: '/dutchie/category-vapes.webp',
  },
  {
    slug: 'sample-topical',
    name: 'Sample topical',
    brand: 'Example brand',
    category: 'Topicals',
    size: '1 sample package',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 2500,
    priceWithTaxCents: 2816,
    imagePath: '/dutchie/category-topicals.webp',
  },
  {
    slug: 'sample-accessory',
    name: 'Sample storage jar',
    brand: 'Example brand',
    category: 'Accessory',
    size: '1 jar',
    thc: 'Not provided in this preview',
    cbd: 'Not provided in this preview',
    priceBeforeTaxCents: 1200,
    priceWithTaxCents: 1307,
    imagePath: null,
  },
];

export const METRO_CATEGORIES = [
  'Flower',
  'Edibles',
  'Pre-Rolls',
  'Concentrates',
  'Vapes',
  'Topicals',
] as const;

export const METRO_PREVIEW_ADDRESS = METRO_BUSINESS_INFO.proposedPremises.address;
export const METRO_DIRECTIONS_URL =
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(METRO_PREVIEW_ADDRESS)}`;

export function formatMetroPreviewPrice(cents: number): string {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}
