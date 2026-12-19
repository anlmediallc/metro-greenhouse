import { guardAdminPage } from '../../../../lib/admin/guard';
import { getAdminSource } from '../../../../lib/admin/source';
import AdminShell from '../../../../components/admin/AdminShell';
import { AdminPageHeader, AdminNotice } from '../../../../components/admin/AdminUi';
import { ProductForm } from '../../../../components/admin/AdminForms';

export const metadata = { title: 'Admin · New product' };

export default async function NewProductPage() {
  await guardAdminPage();
  const src = getAdminSource();
  const [brands, products] = await Promise.all([src.listBrands(), src.listProducts()]);
  return (
    <AdminShell>
      <AdminPageHeader title="Add product" description="Draft a new catalogue entry. Saving is disabled while admin writes are off." />
      {!brands.success ? <AdminNotice tone="warning">Brand list unavailable: {brands.message}</AdminNotice> : null}
      <ProductForm brands={brands.success ? brands.data : []} existingProducts={products.success ? products.data : []} />
    </AdminShell>
  );
}
