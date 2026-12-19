import { guardAdminPage } from '../../lib/admin/guard';
import { getAdminSource } from '../../lib/admin/source';
import AdminShell from '../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable, StatCard } from '../../components/admin/AdminUi';

export default async function AdminDashboard() {
  await guardAdminPage();
  const result = await getAdminSource().getCounts();
  const c = result.success ? result.data : null;

  return (
    <AdminShell>
      <AdminPageHeader title="Admin Dashboard" description="Manage products, brands, events and customer requests." />
      {!result.success ? <AdminUnavailable message={result.message} failed={result.unavailable === false} /> : null}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Products" value={c?.products ?? null} href="/admin/products" />
        <StatCard label="Brands" value={c?.brands ?? null} href="/admin/brands" />
        <StatCard label="Events" value={c?.events ?? null} href="/admin/events" />
        <StatCard label="Hold requests" value={c?.holds ?? null} href="/admin/holds" />
        <StatCard label="RSVPs" value={c?.rsvps ?? null} href="/admin/rsvps" />
      </div>
    </AdminShell>
  );
}
