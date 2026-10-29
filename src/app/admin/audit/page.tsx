import { ScrollText } from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { AuditTable } from "@/components/admin/audit-table";
import { requirePermission } from "@/lib/auth";
import { getAuditLog } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  await requirePermission("audit.view");
  const rows = await getAuditLog(300);

  return (
    <>
      <AdminHeader
        index="13"
        kicker="Club business"
        title="Audit log"
        description="Every admin action, who did it, and when. Useful when several board members are touching the same things."
      />
      <DemoBanner hasDb={hasDB()} />
      <AuditTable rows={rows} />
    </>
  );
}
