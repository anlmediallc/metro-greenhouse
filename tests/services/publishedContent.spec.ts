import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseServer } from '../../lib/supabase/server';
import {
  getPublishedBrands,
  getPublishedEvents,
  getPublishedProductBySlug,
  getPublishedProductImages,
  getPublishedProducts,
} from '../../lib/services/publishedContent';

vi.mock('../../lib/supabase/server', () => ({
  getSupabaseServer: vi.fn(),
}));

const productId = '6d51c808-2f85-4bdf-a9a9-2b45c5986a7d';
const brandId = 'a81cf348-c426-4e98-82e5-c219270ca6e7';
const product = {
  id: productId,
  slug: 'published-cigar',
  brand_id: brandId,
  name: 'Published cigar',
  short_description: 'Published description',
  description: null,
  origin: 'Nicaragua',
  strength: 'medium',
  size: '6 x 50',
  price_cents: 1299,
  call_for_price: false,
  availability: 'available',
  is_new: true,
  staff_pick: false,
  limited_release: false,
  status: 'published',
  metadata: null,
  search_vector: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  deleted_at: null,
};
const brand = {
  id: brandId,
  name: 'Published brand',
  slug: 'published-brand',
  description: null,
  logo_path: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  deleted_at: null,
};
const image = {
  id: 'cff98ead-c02b-493a-b4eb-119e187c9ebd',
  product_id: productId,
  storage_path: 'private-bucket/cigar.webp',
  alt_text: 'Cigar image',
  sort_order: 0,
  metadata: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};
const publishedEvent = {
  id: '1fc773f1-862a-4fdf-af29-a2551f17aa75',
  slug: 'published-tasting',
  title: 'Published tasting',
  short_description: 'An upcoming event',
  description: null,
  image_path: 'https://images.example.test/tasting.webp',
  image_alt: 'Tasting room',
  start_at: '2099-08-10T19:00:00.000Z',
  end_at: '2099-08-10T21:00:00.000Z',
  location: 'Prince Optimo',
  capacity: 10,
  seats_reserved: 3,
  is_full: false,
  status: 'published',
  age_21_plus: true,
  featured: false,
  metadata: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  deleted_at: null,
};

type QueryResponse = { data: unknown; error: { message: string } | null };
type QueryLog = { table: string; method: string; args: unknown[] };

function mockSupabase(responses: Record<string, QueryResponse>) {
  const queries: QueryLog[] = [];
  const client = {
    from(table: string) {
      const response = responses[table] ?? { data: [], error: null };
      const query = {
        select: (...args: unknown[]) => { queries.push({ table, method: 'select', args }); return query; },
        eq: (...args: unknown[]) => { queries.push({ table, method: 'eq', args }); return query; },
        is: (...args: unknown[]) => { queries.push({ table, method: 'is', args }); return query; },
        in: (...args: unknown[]) => { queries.push({ table, method: 'in', args }); return query; },
        order: (...args: unknown[]) => { queries.push({ table, method: 'order', args }); return query; },
        maybeSingle: () => Promise.resolve(response),
        then: (
          onFulfilled: (value: QueryResponse) => unknown,
          onRejected?: (reason: unknown) => unknown,
        ) => Promise.resolve(response).then(onFulfilled, onRejected),
      };
      return query;
    },
  };

  vi.mocked(getSupabaseServer).mockReturnValue(client as unknown as SupabaseClient);
  return queries;
}

describe('published Supabase content reads', () => {
  beforeEach(() => {
    vi.stubEnv('SUPABASE_URL', 'https://mocked.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'mocked-only-not-a-real-key');
    vi.mocked(getSupabaseServer).mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('does not initialize Supabase when server configuration is missing', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');

    await expect(getPublishedProducts()).resolves.toMatchObject({
      success: false,
      unavailable: 'configuration',
    });
    expect(getSupabaseServer).not.toHaveBeenCalled();
  });

  it('loads only published, non-deleted products and maps related brands and public images', async () => {
    const queries = mockSupabase({
      products: { data: [product], error: null },
      brands: { data: [brand], error: null },
      product_images: { data: [image], error: null },
    });

    const result = await getPublishedProducts();

    expect(result).toMatchObject({
      success: true,
      requestsEnabled: true,
      data: [{
        id: productId,
        name: 'Published cigar',
        brand: 'Published brand',
        imageAlt: 'Cigar image',
        imageSrc: undefined,
        strength: 'medium',
        isNew: true,
      }],
    });
    expect(queries).toContainEqual({ table: 'products', method: 'eq', args: ['status', 'published'] });
    expect(queries).toContainEqual({ table: 'products', method: 'is', args: ['deleted_at', null] });
    expect(queries).toContainEqual({ table: 'brands', method: 'in', args: ['id', [brandId]] });
    expect(queries).toContainEqual({ table: 'brands', method: 'is', args: ['deleted_at', null] });
    expect(queries).toContainEqual({
      table: 'product_images',
      method: 'order',
      args: ['sort_order', { ascending: true }],
    });
  });

  it('loads a single published product by slug without falling back to fixtures', async () => {
    const queries = mockSupabase({
      products: { data: product, error: null },
      brands: { data: [brand], error: null },
      product_images: {
        data: [{ ...image, storage_path: '/catalog/cigar.webp' }],
        error: null,
      },
    });

    const result = await getPublishedProductBySlug(product.slug);

    expect(result).toMatchObject({
      success: true,
      data: { id: productId, slug: product.slug, imageSrc: '/catalog/cigar.webp' },
    });
    expect(queries).toContainEqual({ table: 'products', method: 'eq', args: ['slug', product.slug] });
    expect(queries).toContainEqual({ table: 'products', method: 'eq', args: ['status', 'published'] });
  });

  it('maps only published, non-deleted events and derives capacity and event status', async () => {
    const queries = mockSupabase({ events: { data: [publishedEvent], error: null } });

    const result = await getPublishedEvents();

    expect(result).toMatchObject({
      success: true,
      data: [{
        id: publishedEvent.id,
        title: publishedEvent.title,
        imageSrc: publishedEvent.image_path,
        age21plus: true,
        capacityLabel: '7 spots left',
        isPast: false,
      }],
    });
    expect(queries).toContainEqual({ table: 'events', method: 'eq', args: ['status', 'published'] });
    expect(queries).toContainEqual({ table: 'events', method: 'is', args: ['deleted_at', null] });
  });

  it('returns an explicit unavailable result instead of hiding Supabase read failures', async () => {
    mockSupabase({ products: { data: null, error: { message: 'mock read failure' } } });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(getPublishedProducts()).resolves.toMatchObject({
      success: false,
      unavailable: 'query',
      message: 'Live content could not be loaded. Please try again later.',
    });
    expect(errorSpy).toHaveBeenCalledWith('[published-content] Supabase read failed');
  });

  it('exposes explicit read functions for published brands and product images', async () => {
    mockSupabase({
      brands: { data: [brand], error: null },
      product_images: { data: [image], error: null },
      products: { data: [{ id: productId }], error: null },
    });

    await expect(getPublishedBrands()).resolves.toMatchObject({ success: true, data: [brand] });
    await expect(getPublishedProductImages([productId])).resolves.toMatchObject({
      success: true,
      data: [image],
    });
  });

  it('does not return images for unpublished or deleted products', async () => {
    const queries = mockSupabase({
      products: { data: [], error: null },
      product_images: { data: [image], error: null },
    });

    await expect(getPublishedProductImages([productId])).resolves.toMatchObject({
      success: true,
      data: [],
    });
    expect(queries.some((query) => query.table === 'product_images')).toBe(false);
  });
});
