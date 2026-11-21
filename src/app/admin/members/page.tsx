import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { MembersTable } from "@/components/admin/members-table";
import { requirePermission } from "@/lib/auth";
import { getMembers } from "@/lib/admin-queries";
import { getDepartments } from "@/lib/queries";
import { hasDB } from "@/lib/db";
import { roleHas } from "@/lib/constants";

export const metadata: Metadata = { title: "Members" };
export const dynamic = "force-dynamic";

export default async function AdminMembersPage() {
  const session = await requirePermission("members.view");
  const [members, departments] = await Promise.all([getMembers(), getDepartments()]);

  return (
    <>
      <AdminHeader
        index="03"
        kicker="Club"
        title="Members"
        description="Everyone in the club, what they've earned, and their full history. Click a row to open their record."
      />
      <DemoBanner hasDb={hasDB()} />
      <MembersTable
        members={members}
        departments={departments}
        canModify={roleHas(session.role, "members.move")}
        viewerRole={session.role}
        canEditAccounts={roleHas(session.role, "accounts.edit_any")}
      />
    </>
  );
}
