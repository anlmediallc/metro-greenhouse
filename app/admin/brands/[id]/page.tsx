import { notFound } from 'next/navigation';
import { guardAdminPage } from '../../../../lib/admin/guard';
import { getAdminSource } from '../../../../lib/admin/source';
import AdminShell from '../../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../../components/admin/AdminUi';
import { BrandForm } from '../../../../components/admin/AdminForms';

export const metadata = { title: 'Admin · Edit brand' };

export default async function EditBrandPage({ params }: { params: { id: string } }) {
  await guardAdminPage();
  const src = getAdminSource();
  const [brand, all] = await Promise.all([src.getBrand(params.id), src.listBrands()]);
  if (brand.success && !brand.data) notFound();
  return (
    <AdminShell>
      <AdminPageHeader title="Edit brand" description="Review brand details. Saving is disabled while admin writes are off." />
      {brand.success && brand.data ? <BrandForm brand={brand.data} existingBrands={all.success ? all.data : []} /> : !brand.success ? <AdminUnavailable message={brand.message} failed={brand.unavailable === false} /> : null}
    </AdminShell>
  );
}
