import Link from 'next/link';
import { guardAdminPage } from '../../../lib/admin/guard';
import { getAdminSource } from '../../../lib/admin/source';
import AdminShell from '../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../components/admin/AdminUi';
import { BrandsTable } from '../../../components/admin/AdminTables';

export const metadata = { title: 'Admin · Brands' };

export default async function AdminBrandsPage() {
  await guardAdminPage();
  const result = await getAdminSource().listBrands();
  return (
    <AdminShell>
      <AdminPageHeader
        title="Brands"
        description="Search and review brands. Editing is read-only until writes are approved."
        action={<Link href="/admin/brands/new/" className="rounded bg-[var(--color-brass)] px-4 py-2 text-sm font-semibold uppercase tracking-widest text-[var(--color-obsidian)]">Add brand</Link>}
      />
      {result.success ? <BrandsTable brands={result.data} /> : <AdminUnavailable message={result.message} failed={result.unavailable === false} />}
    </AdminShell>
  );
}
