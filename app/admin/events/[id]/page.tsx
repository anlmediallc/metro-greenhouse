import { notFound } from 'next/navigation';
import { guardAdminPage } from '../../../../lib/admin/guard';
import { getAdminSource } from '../../../../lib/admin/source';
import AdminShell from '../../../../components/admin/AdminShell';
import { AdminPageHeader, AdminUnavailable } from '../../../../components/admin/AdminUi';
import { EventForm } from '../../../../components/admin/AdminForms';

export const metadata = { title: 'Admin · Edit event' };

export default async function EditEventPage({ params }: { params: { id: string } }) {
  await guardAdminPage();
  const src = getAdminSource();
  const [event, all] = await Promise.all([src.getEvent(params.id), src.listEvents()]);
  if (event.success && !event.data) notFound();
  return (
    <AdminShell>
      <AdminPageHeader title="Edit event" description="Review event details. Saving is disabled while admin writes are off." />
      {event.success && event.data ? <EventForm event={event.data} existingEvents={all.success ? all.data : []} /> : !event.success ? <AdminUnavailable message={event.message} failed={event.unavailable === false} /> : null}
    </AdminShell>
  );
}
