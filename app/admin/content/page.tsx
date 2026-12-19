import { guardAdminPage } from '../../../lib/admin/guard';
import AdminShell from '../../../components/admin/AdminShell';
import { AdminPageHeader } from '../../../components/admin/AdminUi';
import SiteContentInventory from '../../../components/admin/SiteContentInventory';

export const metadata = { title: 'Admin · Site content' };

export default async function AdminContentPage() {
  await guardAdminPage();
  return (
    <AdminShell>
      <AdminPageHeader title="Site content" description="Placeholder text and images that could be managed here in future." />
      <SiteContentInventory />
    </AdminShell>
  );
}
