export interface EventRow {
  id: string;
  slug: string;
  title: string;
  short_description?: string | null;
  description?: string | null;
  image_path?: string | null;
  image_alt?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  location?: string | null;
  capacity?: number | null;
  seats_reserved: number;
  is_full: boolean;
  status: 'draft' | 'published' | 'cancelled';
  age_21_plus: boolean;
  featured: boolean;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}
