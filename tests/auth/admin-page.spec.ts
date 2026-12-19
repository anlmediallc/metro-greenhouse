import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireAdmin } from '../../lib/auth/server';
import AdminDashboard from '../../app/admin/page';

vi.mock('next/headers', () => ({
  cookies: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock('../../lib/auth/server', () => ({
  requireAdmin: vi.fn(),
}));

describe('admin page authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cookies).mockReturnValue({ get: () => undefined } as never);
  });

  it('redirects unauthenticated visitors to sign-in', async () => {
    vi.mocked(requireAdmin).mockRejectedValue(
      Object.assign(new Error('Unauthenticated'), { status: 401 }),
    );

    await expect(AdminDashboard()).rejects.toThrow('NEXT_REDIRECT:/admin/signin');
    expect(redirect).toHaveBeenCalledWith('/admin/signin');
  });

  it('rejects authenticated visitors without an admin role', async () => {
    vi.mocked(requireAdmin).mockRejectedValue(
      Object.assign(new Error('Forbidden'), { status: 403 }),
    );

    await expect(AdminDashboard()).rejects.toThrow('NEXT_REDIRECT:/');
    expect(redirect).toHaveBeenCalledWith('/');
  });

  it('renders the dashboard for an authorized admin', async () => {
    vi.mocked(requireAdmin).mockResolvedValue({ id: 'admin-1', role: 'admin' });

    const page = await AdminDashboard();
    expect(page).toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });
});
