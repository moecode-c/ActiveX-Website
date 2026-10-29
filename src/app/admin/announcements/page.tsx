import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import { requirePermission } from "@/lib/auth";
import { getAdminAnnouncements } from "@/lib/admin-queries";
import { getDepartments } from "@/lib/queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Announcements" };
export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  await requirePermission("announcements.manage");
  const [announcements, departments] = await Promise.all([
    getAdminAnnouncements(),
    getDepartments(),
  ]);

  return (
    <>
      <AdminHeader
        index="07"
        kicker="Operations"
        title="Announcements"
        description="Post club-wide or to specific departments. Members see them on their dashboard, and you can see who has read each one."
      />
      <DemoBanner hasDb={hasDB()} />
      <AnnouncementsManager announcements={announcements} departments={departments} />
    </>
  );
}
