import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireAdmin } from '../auth/server';

// Every admin page must call this before reading data or rendering.
export async function guardAdminPage() {
  const store = cookies();
  try {
    return await requireAdmin(store);
  } catch (error) {
    if (error instanceof Error && 'status' in error && typeof error.status === 'number') {
      if (error.status === 401) {
        // An expired access cookie with a refresh cookie goes through the refresh route, which re-checks the role.
        if (store.get('sb-refresh-token')?.value) redirect('/admin/session/refresh/');
        redirect('/admin/signin');
      }
      if (error.status === 403) redirect('/');
    }
    throw error;
  }
}
