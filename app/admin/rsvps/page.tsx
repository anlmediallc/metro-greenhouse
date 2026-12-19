import { guardAdminPage } from '../../../lib/admin/guard';
import { getAdminSource } from '../../../lib/admin/source';
import AdminShell from '../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../components/admin/AdminUi';
import { RsvpsTable } from '../../../components/admin/AdminTables';

export const metadata = { title: 'Admin · RSVPs' };

export default async function AdminRsvpsPage() {
  await guardAdminPage();
  const result = await getAdminSource().listRsvps();
  return (
    <AdminShell>
      <AdminPageHeader title="RSVPs" description="Event registrations. Read-only." />
      {result.success ? <RsvpsTable rsvps={result.data} /> : <AdminUnavailable message={result.message} failed={result.unavailable === false} />}
    </AdminShell>
  );
}
