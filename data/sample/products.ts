import type ProductUI from '../../types/product';

// Temporary sample product fixtures for design review only.
// Location: next-app/data/sample/products.ts

const products: ProductUI[] = [
  {
    id: 'p1',
    slug: 'sample-cig-1',
    brand: 'Prince Optimo',
    name: 'Very Long Product Name Example That Should Wrap Gracefully In The Card Layout',
    shortDescription: 'A sample cigar for UI showcase',
    origin: 'Nicaragua',
    strength: 'full',
    size: '6 x 52 Toro',
    priceCents: 1299,
    availability: 'available',
  imageSrc: '/images/sample-1.svg',
    imageAlt: 'Sample cigar',
    isNew: true
  },
  {
    id: 'p2',
    slug: 'sample-cig-2',
    brand: 'Prince Optimo',
    name: 'Unavailable Product',
    shortDescription: 'Out of stock for demo',
    origin: 'Dominican Republic',
    strength: 'medium',
    size: '5 x 50 Robusto',
    availability: 'unavailable',
    priceCents: undefined,
  imageSrc: '/images/sample-2.svg',
    imageAlt: 'Unavailable sample cigar'
  },
  {
    id: 'p3',
    slug: 'sample-cig-3',
    brand: 'Prince Optimo',
    name: 'Call for Price Product',
    shortDescription: 'Price on request',
    origin: 'Honduras',
    strength: 'medium-full',
    size: '6 x 50 Toro',
    callForPrice: true,
    availability: 'call',
    priceCents: undefined,
  imageSrc: '/images/sample-3.svg',
    imageAlt: 'Call for price sample'
  }
];

export default products;
