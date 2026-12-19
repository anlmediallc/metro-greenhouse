import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { BrandRow } from '../../types/database/brand-row';
import type { EventRow } from '../../types/database/event-row';
import type { ProductImageRow } from '../../types/database/product-image-row';
import type { ProductRow } from '../../types/database/product-row';
import type EventUI from '../../types/event';
import type ProductUI from '../../types/product';
import { mapEventRowToUI } from '../mappers/eventMapper';
import { mapProductRowToUI } from '../mappers/productMapper';
import { getSupabaseServer } from '../supabase/server';

export type PublishedContentResult<T> =
  | { success: true; data: T; requestsEnabled: boolean }
  | { success: false; unavailable: 'configuration' | 'query'; message: string };

const CONFIGURATION_MESSAGE = 'Live content is unavailable until server-side Supabase is configured.';
const QUERY_MESSAGE = 'Live content could not be loaded. Please try again later.';

const PRODUCT_COLUMNS =
  'id,slug,brand_id,name,short_description,origin,strength,size,price_cents,call_for_price,availability,is_new,staff_pick,limited_release,status,metadata,search_vector,created_at,updated_at,deleted_at';
const BRAND_COLUMNS = 'id,name,slug,description,logo_path,created_at,updated_at,deleted_at';
const PRODUCT_IMAGE_COLUMNS =
  'id,product_id,storage_path,alt_text,sort_order,metadata,created_at,updated_at';
const EVENT_COLUMNS =
  'id,slug,title,short_description,description,image_path,image_alt,start_at,end_at,location,capacity,seats_reserved,is_full,status,age_21_plus,featured,metadata,created_at,updated_at,deleted_at';

function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function unavailable<T>(kind: 'configuration' | 'query'): PublishedContentResult<T> {
  return kind === 'configuration'
    ? { success: false, unavailable: kind, message: CONFIGURATION_MESSAGE }
    : { success: false, unavailable: kind, message: QUERY_MESSAGE };
}

function getClient(): { client: SupabaseClient } | { unavailable: 'configuration' | 'query' } {
  if (!isSupabaseConfigured()) return { unavailable: 'configuration' };
  try {
    return { client: getSupabaseServer() };
  } catch {
    console.error('[published-content] Supabase client initialization failed');
    return { unavailable: 'query' };
  }
}

function queryFailed() {
  console.error('[published-content] Supabase read failed');
  return unavailable<never>('query');
}

export async function getPublishedBrands(
  brandIds?: string[],
): Promise<PublishedContentResult<BrandRow[]>> {
  if (brandIds?.length === 0) {
    return { success: true, data: [], requestsEnabled: isSupabaseConfigured() };
  }

  const clientResult = getClient();
  if ('unavailable' in clientResult) return unavailable(clientResult.unavailable);
  const supabase = clientResult.client;

  try {
    let query = supabase
      .from('brands')
      .select(BRAND_COLUMNS)
      .is('deleted_at', null);
    if (brandIds) query = query.in('id', brandIds);
    const { data, error } = await query;

    if (error) return queryFailed();
    return {
      success: true,
      data: (data ?? []) as unknown as BrandRow[],
      requestsEnabled: true,
    };
  } catch {
    return queryFailed();
  }
}

async function readProductImages(
  supabase: SupabaseClient,
  productIds: string[],
): Promise<PublishedContentResult<ProductImageRow[]>> {
  if (productIds.length === 0) {
    return { success: true, data: [], requestsEnabled: isSupabaseConfigured() };
  }

  try {
    const { data, error } = await supabase
      .from('product_images')
      .select(PRODUCT_IMAGE_COLUMNS)
      .in('product_id', productIds)
      .order('sort_order', { ascending: true });

    if (error) return queryFailed();
    return {
      success: true,
      data: (data ?? []) as unknown as ProductImageRow[],
      requestsEnabled: true,
    };
  } catch {
    return queryFailed();
  }
}

export async function getPublishedProductImages(
  productIds: string[],
): Promise<PublishedContentResult<ProductImageRow[]>> {
  if (productIds.length === 0) {
    return { success: true, data: [], requestsEnabled: isSupabaseConfigured() };
  }

  const clientResult = getClient();
  if ('unavailable' in clientResult) return unavailable(clientResult.unavailable);
  const supabase = clientResult.client;

  try {
    const { data, error } = await supabase
      .from('products')
      .select('id')
      .in('id', productIds)
      .eq('status', 'published')
      .is('deleted_at', null);

    if (error) return queryFailed();
    const publishedProductIds = ((data ?? []) as Array<{ id: string }>).map((row) => row.id);
    return readProductImages(supabase, publishedProductIds);
  } catch {
    return queryFailed();
  }
}

async function mapPublishedProducts(
  rows: ProductRow[],
  supabase: SupabaseClient,
): Promise<PublishedContentResult<ProductUI[]>> {
  const brandIds = [...new Set(rows.flatMap((row) => row.brand_id ? [row.brand_id] : []))];
  const [brandsResult, imagesResult] = await Promise.all([
    getPublishedBrands(brandIds),
    readProductImages(supabase, rows.map((row) => row.id)),
  ]);

  if (!brandsResult.success || !imagesResult.success) {
    return unavailable('query');
  }

  const brandsById = new Map(brandsResult.data.map((brand) => [brand.id, brand]));
  const firstImageByProductId = new Map<string, ProductImageRow>();
  const imagesByProductId = new Map<string, ProductImageRow[]>();
  for (const image of imagesResult.data) {
    if (!firstImageByProductId.has(image.product_id)) {
      firstImageByProductId.set(image.product_id, image);
    }
    imagesByProductId.set(image.product_id, [...(imagesByProductId.get(image.product_id) ?? []), image]);
  }

  return {
    success: true,
    data: rows.map((row) =>
      mapProductRowToUI(
        row,
        row.brand_id ? brandsById.get(row.brand_id) : undefined,
        firstImageByProductId.get(row.id),
        imagesByProductId.get(row.id),
      ),
    ),
    requestsEnabled: isSupabaseConfigured(),
  };
}

export async function getPublishedProducts(): Promise<PublishedContentResult<ProductUI[]>> {
  const clientResult = getClient();
  if ('unavailable' in clientResult) return unavailable(clientResult.unavailable);
  const supabase = clientResult.client;

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_COLUMNS)
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('name', { ascending: true });

    if (error) return queryFailed();
    return await mapPublishedProducts((data ?? []) as unknown as ProductRow[], supabase);
  } catch {
    return queryFailed();
  }
}

export async function getPublishedProductBySlug(
  slug: string,
): Promise<PublishedContentResult<ProductUI | null>> {
  const clientResult = getClient();
  if ('unavailable' in clientResult) return unavailable(clientResult.unavailable);
  const supabase = clientResult.client;

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_COLUMNS)
      .eq('slug', slug)
      .eq('status', 'published')
      .is('deleted_at', null)
      .maybeSingle();

    if (error) return queryFailed();
    if (!data) return { success: true, data: null, requestsEnabled: true };

    const result = await mapPublishedProducts([data as unknown as ProductRow], supabase);
    if (!result.success) return result;
    return { success: true, data: result.data[0] ?? null, requestsEnabled: true };
  } catch {
    return queryFailed();
  }
}

export async function getPublishedEvents(): Promise<PublishedContentResult<EventUI[]>> {
  const clientResult = getClient();
  if ('unavailable' in clientResult) return unavailable(clientResult.unavailable);
  const supabase = clientResult.client;

  try {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_COLUMNS)
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('start_at', { ascending: true, nullsFirst: false });

    if (error) return queryFailed();
    return {
      success: true,
      data: ((data ?? []) as unknown as EventRow[]).map(mapEventRowToUI),
      requestsEnabled: true,
    };
  } catch {
    return queryFailed();
  }
}
