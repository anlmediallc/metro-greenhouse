// Central register of every image slot on the public site.
// No real photograph has been approved yet, so every entry is awaiting approval and no entry points at a file.
// An entry may only become 'verified' once it has a local `file` under public/images/ and documented rights.

export type ImageVerificationStatus = 'awaiting-approved-photography' | 'verified';

export interface ImageManifestEntry {
  id: string;
  /** Local path under public/, e.g. /images/products/example.jpg. Absent until approved. */
  file?: string;
  page: string;
  subject: string;
  alt: string;
  rights: string;
  status: ImageVerificationStatus;
}

export const IMAGE_MANIFEST: readonly ImageManifestEntry[] = [
  {
    id: 'home-hero',
    page: '/',
    subject: 'Prince Optimo storefront or interior',
    alt: 'Prince Optimo store interior',
    rights: 'None established. Previous hotlinked stock photo removed.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'home-humidor',
    page: '/ and /humidor',
    subject: 'Walk-in humidor',
    alt: 'The Prince Optimo walk-in humidor',
    rights: 'Owner-supplied photograph required.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'home-visit',
    page: '/ and /visit',
    subject: 'Store exterior or entrance',
    alt: 'The Prince Optimo storefront',
    rights: 'Owner-supplied photograph required.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'age-gate',
    page: 'Age verification',
    subject: 'Decorative background (optional)',
    alt: '',
    rights: 'Currently a CSS gradient; no photograph needed.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'club-hero',
    page: '/club',
    subject: 'Cigar Club event or lounge',
    alt: 'Prince Optimo Cigar Club',
    rights: 'Owner-supplied photograph required once the program is confirmed.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'products',
    page: '/catalog, /catalog/[slug], home sections, brand and search views',
    subject: 'Each product: manufacturer, brand, line, vitola, packaging',
    alt: 'Supplied per product in product_images.alt_text',
    rights: 'Manufacturer permission or owner-taken photograph required per product. Do not substitute another cigar.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'brands',
    page: '/brands',
    subject: 'Brand logos',
    alt: 'Supplied per brand',
    rights: 'Logos are trademarks; written permission required.',
    status: 'awaiting-approved-photography',
  },
  {
    id: 'events',
    page: '/events',
    subject: 'Event imagery',
    alt: 'Supplied per event in events.image_alt',
    rights: 'Owner-supplied per event.',
    status: 'awaiting-approved-photography',
  },
];

export function pendingImageEntries(): ImageManifestEntry[] {
  return IMAGE_MANIFEST.filter((entry) => entry.status !== 'verified');
}
