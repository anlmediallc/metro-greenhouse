import { notFound } from 'next/navigation';
import { guardAdminPage } from '../../../../lib/admin/guard';
import { getAdminSource } from '../../../../lib/admin/source';
import AdminShell from '../../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../../components/admin/AdminUi';
import { ProductForm } from '../../../../components/admin/AdminForms';

export const metadata = { title: 'Admin · Edit product' };

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await guardAdminPage();
  const src = getAdminSource();
  const [product, brands, products] = await Promise.all([src.getProduct(params.id), src.listBrands(), src.listProducts()]);
  if (product.success && !product.data) notFound();
  return (
    <AdminShell>
      <AdminPageHeader title="Edit product" description="Review product details. Saving is disabled while admin writes are off." />
      {product.success && product.data ? (
        <ProductForm product={product.data} brands={brands.success ? brands.data : []} existingProducts={products.success ? products.data : []} />
      ) : !product.success ? (
        <AdminUnavailable message={product.message} failed={product.unavailable === false} />
      ) : null}
    </AdminShell>
  );
}
