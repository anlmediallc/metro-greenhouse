export interface ProductRow {
  id: string;
  slug: string;
  brand_id?: string | null;
  name: string;
  short_description?: string | null;
  description?: string | null;
  origin?: string | null;
  strength?: 'mild' | 'medium' | 'medium-full' | 'full' | null;
  size?: string | null;
  price_cents?: number | null;
  call_for_price: boolean;
  availability: 'available' | 'limited' | 'call' | 'unavailable';
  is_new: boolean;
  staff_pick: boolean;
  limited_release: boolean;
  status: 'draft' | 'published' | 'archived';
  metadata?: Record<string, unknown> | null;
  search_vector?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}
