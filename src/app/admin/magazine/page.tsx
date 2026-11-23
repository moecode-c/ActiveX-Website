import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { MagazineList } from "@/components/admin/magazine-list";
import { requirePermission } from "@/lib/auth";
import { getAdminIssues } from "@/lib/magazine-queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Magazine" };
export const dynamic = "force-dynamic";

export default async function AdminMagazinePage() {
  await requirePermission("magazine.manage");
  const issues = await getAdminIssues();

  return (
    <>
      <AdminHeader
        index="08"
        kicker="Publishing"
        title="Magazine"
        description="Make the club magazine. Every page is yours to design: pick a starting layout, then add, move and restyle anything. Published issues appear on /magazine."
      />
      <DemoBanner hasDb={hasDB()} />
      <MagazineList issues={issues} />
    </>
  );
}
