import type { BrandRow } from '../../types/database/brand-row';
import type { EventRow } from '../../types/database/event-row';
import type { ProductImageRow } from '../../types/database/product-image-row';
import type { ProductRow } from '../../types/database/product-row';

export type AdminBrand = BrandRow;
export type AdminEvent = EventRow;
export type AdminProductImage = ProductImageRow;
export type AdminProduct = ProductRow & { brand_name?: string | null; images?: ProductImageRow[] };

export type HoldStatus = 'pending' | 'confirmed' | 'ready' | 'picked_up' | 'cancelled' | 'expired';
export type RegistrationStatus = 'registered' | 'cancelled' | 'waitlisted';

export interface AdminHold {
  id: string;
  product_id: string | null;
  product_name?: string | null;
  name: string | null;
  email: string;
  phone: string | null;
  quantity: number;
  preferred_pickup_window: string | null;
  notes: string | null;
  status: HoldStatus;
  requested_at: string;
  expires_at: string | null;
}

export interface AdminRsvp {
  id: string;
  event_id: string;
  event_title?: string | null;
  name: string | null;
  email: string;
  phone: string | null;
  seats: number;
  status: RegistrationStatus;
  created_at: string;
}

export interface AdminCounts {
  products: number;
  brands: number;
  events: number;
  holds: number;
  rsvps: number;
}

export type AdminResult<T> =
  | { success: true; data: T }
  | { success: false; unavailable: boolean; message: string };

// Read-only by design: no mutation methods exist until a staging project is approved.
export interface AdminReadSource {
  getCounts(): Promise<AdminResult<AdminCounts>>;
  listProducts(): Promise<AdminResult<AdminProduct[]>>;
  getProduct(id: string): Promise<AdminResult<AdminProduct | null>>;
  listBrands(): Promise<AdminResult<AdminBrand[]>>;
  getBrand(id: string): Promise<AdminResult<AdminBrand | null>>;
  listEvents(): Promise<AdminResult<AdminEvent[]>>;
  getEvent(id: string): Promise<AdminResult<AdminEvent | null>>;
  listHolds(): Promise<AdminResult<AdminHold[]>>;
  listRsvps(): Promise<AdminResult<AdminRsvp[]>>;
}
