import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { EventsManager } from "@/components/admin/events-manager";
import { requirePermission } from "@/lib/auth";
import { getAdminEvents } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Events" };
export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  await requirePermission("events.manage");
  const events = await getAdminEvents();

  return (
    <>
      <AdminHeader
        index="05"
        kicker="Operations"
        title="Events & sessions"
        description="Any board member can create any event — events aren't tied to a department. Media uploads live inside the event editor."
      />
      <DemoBanner hasDb={hasDB()} />
      <EventsManager events={events} />
    </>
  );
}
