export interface BrandRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_path: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}
