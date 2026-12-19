import Link from 'next/link';
import { guardAdminPage } from '../../../lib/admin/guard';
import { getAdminSource } from '../../../lib/admin/source';
import AdminShell from '../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../components/admin/AdminUi';
import { EventsTable } from '../../../components/admin/AdminTables';

export const metadata = { title: 'Admin · Events' };

export default async function AdminEventsPage() {
  await guardAdminPage();
  const result = await getAdminSource().listEvents();
  return (
    <AdminShell>
      <AdminPageHeader
        title="Events"
        description="Search and review events. Editing is read-only until writes are approved."
        action={<Link href="/admin/events/new/" className="rounded bg-[var(--color-brass)] px-4 py-2 text-sm font-semibold uppercase tracking-widest text-[var(--color-obsidian)]">Add event</Link>}
      />
      {result.success ? <EventsTable events={result.data} /> : <AdminUnavailable message={result.message} failed={result.unavailable === false} />}
    </AdminShell>
  );
}
