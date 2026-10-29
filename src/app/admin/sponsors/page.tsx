import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { SponsorsManager } from "@/components/admin/sponsors-manager";
import { requirePermission } from "@/lib/auth";
import { getAdminSponsors } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Sponsors" };
export const dynamic = "force-dynamic";

export default async function AdminSponsorsPage() {
  await requirePermission("sponsors.manage");
  const sponsors = await getAdminSponsors();

  return (
    <>
      <AdminHeader
        index="11"
        kicker="Club business"
        title="Sponsors & partners"
        description="Manage partners, their offer codes, and the view and click numbers you can show them at renewal."
      />
      <DemoBanner hasDb={hasDB()} />
      <SponsorsManager sponsors={sponsors as never} />
    </>
  );
}
