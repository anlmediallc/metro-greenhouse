import { guardAdminPage } from '../../../../lib/admin/guard';
import { getAdminSource } from '../../../../lib/admin/source';
import AdminShell from '../../../../components/admin/AdminShell';
import { AdminPageHeader } from '../../../../components/admin/AdminUi';
import { EventForm } from '../../../../components/admin/AdminForms';

export const metadata = { title: 'Admin · New event' };

export default async function NewEventPage() {
  await guardAdminPage();
  const events = await getAdminSource().listEvents();
  return (
    <AdminShell>
      <AdminPageHeader title="Add event" description="Draft a new event. Saving is disabled while admin writes are off." />
      <EventForm existingEvents={events.success ? events.data : []} />
    </AdminShell>
  );
}
