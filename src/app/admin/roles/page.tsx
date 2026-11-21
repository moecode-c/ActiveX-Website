import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { RolesManager } from "@/components/admin/roles-manager";
import { requirePermission } from "@/lib/auth";
import { getMembers } from "@/lib/admin-queries";
import { getDepartments } from "@/lib/queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Roles & departments" };
export const dynamic = "force-dynamic";

export default async function AdminRolesPage() {
  const session = await requirePermission("roles.assign_head");
  const [members, departments] = await Promise.all([getMembers(), getDepartments()]);

  return (
    <>
      <AdminHeader
        index="04"
        kicker="Club"
        title="Roles & departments"
        description="One person holds exactly one role. Each department has exactly one Head and any number of Co-Heads."
      />
      <DemoBanner hasDb={hasDB()} />
      <RolesManager members={members} departments={departments} viewerRole={session.role} />
    </>
  );
}
