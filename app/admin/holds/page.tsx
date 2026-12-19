import { guardAdminPage } from '../../../lib/admin/guard';
import { getAdminSource } from '../../../lib/admin/source';
import AdminShell from '../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../components/admin/AdminUi';
import { HoldsTable } from '../../../components/admin/AdminTables';

export const metadata = { title: 'Admin · Hold requests' };

export default async function AdminHoldsPage() {
  await guardAdminPage();
  const result = await getAdminSource().listHolds();
  return (
    <AdminShell>
      <AdminPageHeader title="Hold requests" description="Customer hold requests and their details. Read-only." />
      {result.success ? <HoldsTable holds={result.data} /> : <AdminUnavailable message={result.message} failed={result.unavailable === false} />}
    </AdminShell>
  );
}
