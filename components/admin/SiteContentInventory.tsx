import { AdminNotice } from './AdminUi';

// Placeholder text and images found in the public site that an admin could eventually manage.
export const SITE_CONTENT_ITEMS = [
  { area: 'Site-wide', item: 'Announcement bar message', where: 'Header', status: 'Hard-coded' },
  { area: 'Site-wide', item: 'Footer text and pending-policy notice', where: 'Footer', status: 'Hard-coded' },
  { area: 'Site-wide', item: 'Store address, phone and hours', where: 'Visit page, footer', status: 'Unverified — currently shown as pending' },
  { area: 'Homepage', item: 'Hero headline, copy and image', where: '/', status: 'Hard-coded, CSS backdrop (photo awaiting approval)' },
  { area: 'Humidor', item: 'Page copy and hero image', where: '/humidor', status: 'Hard-coded, CSS backdrop (photo awaiting approval)' },
  { area: 'Cigar Club', item: 'Membership description and benefits', where: '/club', status: 'Hard-coded, pending verification' },
  { area: 'Visit', item: 'FAQ entries', where: '/visit', status: 'Hard-coded' },
  { area: 'SEO', item: 'Default page title and description', where: 'Root layout', status: 'Hard-coded' },
] as const;

export default function SiteContentInventory() {
  return (
    <>
      <AdminNotice>
        These items are currently fixed in code. A <code>site_settings</code> table exists in the database but is not readable or writable
        from the admin yet, so editing is disabled.
      </AdminNotice>
      <div className="overflow-x-auto rounded border border-[var(--color-border)]">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">Site content that could be managed in future</caption>
          <thead className="bg-[var(--color-charcoal)] text-xs uppercase tracking-widest text-[var(--color-muted)]">
            <tr>
              {['Area', 'Content', 'Location', 'Current state', 'Edit'].map((h) => (
                <th key={h} scope="col" className="px-3 py-3 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-ivory)]">
            {SITE_CONTENT_ITEMS.map((c) => (
              <tr key={c.item}>
                <td className="px-3 py-3">{c.area}</td>
                <td className="px-3 py-3">{c.item}</td>
                <td className="px-3 py-3">{c.where}</td>
                <td className="px-3 py-3">{c.status}</td>
                <td className="px-3 py-3">
                  <button type="button" disabled className="cursor-not-allowed text-[var(--color-muted)] opacity-60" aria-label={`Edit ${c.item} (disabled)`}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
