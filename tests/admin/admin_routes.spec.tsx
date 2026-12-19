import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cookies } from 'next/headers';
import { requireAdmin } from '../../lib/auth/server';
import * as source from '../../lib/admin/source';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  usePathname: () => '/admin',
}));
vi.mock('../../lib/auth/server', () => ({ requireAdmin: vi.fn() }));

import AdminDashboard from '../../app/admin/page';
import Products from '../../app/admin/products/page';
import NewProduct from '../../app/admin/products/new/page';
import EditProduct from '../../app/admin/products/[id]/page';
import Brands from '../../app/admin/brands/page';
import NewBrand from '../../app/admin/brands/new/page';
import EditBrand from '../../app/admin/brands/[id]/page';
import Events from '../../app/admin/events/page';
import NewEvent from '../../app/admin/events/new/page';
import EditEvent from '../../app/admin/events/[id]/page';
import Holds from '../../app/admin/holds/page';
import Rsvps from '../../app/admin/rsvps/page';
import Content from '../../app/admin/content/page';

const params = { params: { id: '11111111-1111-4111-8111-111111111111' } } as never;
const pages: Array<[string, () => Promise<unknown>]> = [
  ['overview', () => AdminDashboard()],
  ['products', () => Products()],
  ['products/new', () => NewProduct()],
  ['products/[id]', () => EditProduct(params)],
  ['brands', () => Brands()],
  ['brands/new', () => NewBrand()],
  ['brands/[id]', () => EditBrand(params)],
  ['events', () => Events()],
  ['events/new', () => NewEvent()],
  ['events/[id]', () => EditEvent(params)],
  ['holds', () => Holds()],
  ['rsvps', () => Rsvps()],
  ['content', () => Content()],
];

describe.each(pages)('admin page %s', (_name, render) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cookies).mockReturnValue({ get: () => undefined } as never);
  });

  it('redirects anonymous visitors to sign-in without touching data', async () => {
    const spy = vi.spyOn(source, 'getAdminSource');
    vi.mocked(requireAdmin).mockRejectedValue(Object.assign(new Error('Unauthenticated'), { status: 401 }));
    await expect(render()).rejects.toThrow('NEXT_REDIRECT:/admin/signin');
    expect(spy).not.toHaveBeenCalled();
  });

  it('redirects non-admin roles home without touching data', async () => {
    const spy = vi.spyOn(source, 'getAdminSource');
    vi.mocked(requireAdmin).mockRejectedValue(Object.assign(new Error('Forbidden'), { status: 403 }));
    await expect(render()).rejects.toThrow('NEXT_REDIRECT:/');
    expect(spy).not.toHaveBeenCalled();
  });

  it('does not swallow unexpected errors', async () => {
    vi.mocked(requireAdmin).mockRejectedValue(new Error('boom'));
    await expect(render()).rejects.toThrow('boom');
  });

  it('renders for an authorized admin', async () => {
    vi.mocked(requireAdmin).mockResolvedValue({ id: 'a', role: 'admin' });
    // edit pages render an error notice (no database client in this test) rather than 404
    await expect(render()).resolves.toBeTruthy();
  });
});
