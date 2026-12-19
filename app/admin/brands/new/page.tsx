import { guardAdminPage } from '../../../../lib/admin/guard';
import { getAdminSource } from '../../../../lib/admin/source';
import AdminShell from '../../../../components/admin/AdminShell';
import { AdminPageHeader } from '../../../../components/admin/AdminUi';
import { BrandForm } from '../../../../components/admin/AdminForms';

export const metadata = { title: 'Admin · New brand' };

export default async function NewBrandPage() {
  await guardAdminPage();
  const brands = await getAdminSource().listBrands();
  return (
    <AdminShell>
      <AdminPageHeader title="Add brand" description="Draft a new brand. Saving is disabled while admin writes are off." />
      <BrandForm existingBrands={brands.success ? brands.data : []} />
    </AdminShell>
  );
}
