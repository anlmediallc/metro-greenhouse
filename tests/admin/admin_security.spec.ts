import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { disconnectedAdminSource, ADMIN_DATA_UNAVAILABLE_MESSAGE } from '../../lib/admin/source';
import { brandFormSchema, eventFormSchema, productFormSchema } from '../../lib/admin/schemas';
import { metadata } from '../../app/admin/layout';

const root = path.resolve(__dirname, '../..');
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('admin security posture', () => {
  it('marks every admin page noindex via the layout', () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });

  it('disconnected source returns unavailable for every read and never succeeds', async () => {
    for (const fn of Object.values(disconnectedAdminSource)) {
      const r = await (fn as (id: string) => Promise<{ success: boolean; message?: string }>)('x');
      expect(r.success).toBe(false);
      expect(r.message).toBe(ADMIN_DATA_UNAVAILABLE_MESSAGE);
    }
  });

  it('exposes no mutation methods on the data source', () => {
    for (const key of Object.keys(disconnectedAdminSource)) {
      expect(key).toMatch(/^(get|list)/);
    }
  });

  it('admin UI and data code never reference Supabase clients, service-role keys or fetch writes', () => {
    const files = [...walk(path.join(root, 'components/admin')), ...walk(path.join(root, 'lib/admin')), ...walk(path.join(root, 'app/admin/products')), ...walk(path.join(root, 'app/admin/brands')), ...walk(path.join(root, 'app/admin/events')), ...walk(path.join(root, 'app/admin/holds')), ...walk(path.join(root, 'app/admin/rsvps')), ...walk(path.join(root, 'app/admin/content'))];
    for (const f of files) {
      // The prepared (disabled, unwired) write handlers are checked by write_infrastructure_8d.spec.ts.
      if (f.endsWith('writeHandlers.ts')) continue;
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/SERVICE_ROLE|supabaseClient|createClient|\.insert\(|\.update\(|\.delete\(|\.upsert\(|\.rpc\(|fetch\(|method:\s*['"](POST|PUT|PATCH|DELETE)/);
    }
  });

  it('every admin page calls the server-side guard before reading data', () => {
    const pages = walk(path.join(root, 'app/admin')).filter((f) =>     f.endsWith('page.tsx') && !f.includes('signin') && !f.includes('forgot-password') && !f.includes('reset-password'));
    expect(pages.length).toBeGreaterThanOrEqual(13);
    for (const f of pages) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toContain('await guardAdminPage()');
      expect(src.indexOf('guardAdminPage()'), f).toBeLessThan(src.indexOf('getAdminSource()') === -1 ? Infinity : src.indexOf('getAdminSource()'));
    }
  });
});

describe('form schemas', () => {
  const product = {
    name: 'Test', slug: 'test-cigar', call_for_price: false, availability: 'available', status: 'draft',
    is_new: false, staff_pick: false, limited_release: false,
  };
  it('accepts a valid product and rejects bad slug, price, and price+call_for_price', () => {
    expect(productFormSchema.safeParse(product).success).toBe(true);
    expect(productFormSchema.safeParse({ ...product, slug: 'Bad Slug' }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...product, price: '12.345' }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...product, price: '10', call_for_price: true }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...product, status: 'live' }).success).toBe(false);
  });
  it('validates brands', () => {
    expect(brandFormSchema.safeParse({ name: 'A', slug: 'a' }).success).toBe(true);
    expect(brandFormSchema.safeParse({ name: '', slug: 'a' }).success).toBe(false);
  });
  it('validates events: publish needs a start, end not before start, integer capacity', () => {
    const ev = { title: 'T', slug: 't', status: 'draft', age_21_plus: true, featured: false };
    expect(eventFormSchema.safeParse(ev).success).toBe(true);
    expect(eventFormSchema.safeParse({ ...ev, status: 'published' }).success).toBe(false);
    expect(eventFormSchema.safeParse({ ...ev, start_at: '2030-01-02T10:00', end_at: '2030-01-01T10:00' }).success).toBe(false);
    expect(eventFormSchema.safeParse({ ...ev, capacity: '1.5' }).success).toBe(false);
  });
});
