import Link from 'next/link';
import { guardAdminPage } from '../../../lib/admin/guard';
import { getAdminSource } from '../../../lib/admin/source';
import AdminShell from '../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../components/admin/AdminUi';
import { ProductsTable } from '../../../components/admin/AdminTables';

export const metadata = { title: 'Admin · Products' };

export default async function AdminProductsPage() {
  await guardAdminPage();
  const result = await getAdminSource().listProducts();
  return (
    <AdminShell>
      <AdminPageHeader
        title="Products"
        description="Search, filter and review the catalogue. Editing is read-only until writes are approved."
        action={<Link href="/admin/products/new/" className="rounded bg-[var(--color-brass)] px-4 py-2 text-sm font-semibold uppercase tracking-widest text-[var(--color-obsidian)] hover:bg-[var(--color-brass-hover,#C49A56)]">Add product</Link>}
      />
      {result.success ? <ProductsTable products={result.data} /> : <AdminUnavailable message={result.message} failed={result.unavailable === false} />}
    </AdminShell>
  );
}
