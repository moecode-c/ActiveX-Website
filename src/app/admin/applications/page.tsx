import type { Metadata } from "next";
import { CheckCircle2, Clock, FileText, UserCheck, XCircle } from "lucide-react";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { ApplicationsBoard } from "@/components/admin/applications-board";
import { CycleToggle } from "@/components/admin/cycle-toggle";
import { Stat } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getApplications, getApplicationFunnel, getMembers } from "@/lib/admin-queries";
import { getDepartments, getSettings } from "@/lib/queries";
import { hasDB } from "@/lib/db";
import { isLeadership } from "@/lib/constants";

export const metadata: Metadata = { title: "Applications" };
export const dynamic = "force-dynamic";

export default async function AdminApplicationsPage() {
  const session = await requirePermission("applications.view");

  const [applications, funnel, departments, members, settings] = await Promise.all([
    getApplications(),
    getApplicationFunnel(),
    getDepartments(),
    getMembers(),
    getSettings(),
  ]);

  const boardMembers = members
    .filter((m) => m.role !== "member")
    .map((m) => ({ _id: m._id, name: m.name }));

  return (
    <>
      <AdminHeader
        index="02"
        kicker="Club"
        title="Applications"
        description="Review, interview and decide. Accepting a candidate activates their account straight away."
        action={
          isLeadership(session.role) ? (
            <CycleToggle open={settings.applicationsOpen} cycle={settings.currentCycle} />
          ) : null
        }
      />

      <DemoBanner hasDb={hasDB()} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="Total received"
          value={funnel.total}
          icon={<FileText className="size-4" />}
          accent="#203FD7"
        />
        <Stat
          label="Pending"
          value={funnel.pending}
          icon={<Clock className="size-4" />}
          accent="#FED501"
        />
        <Stat
          label="Interviewed"
          value={funnel.interviewed}
          icon={<UserCheck className="size-4" />}
          accent="#7C5CD6"
        />
        <Stat
          label="Accepted"
          value={funnel.accepted}
          sub={funnel.total ? `${Math.round((funnel.accepted / funnel.total) * 100)}% of applicants` : undefined}
          icon={<CheckCircle2 className="size-4" />}
          accent="#4C9F70"
        />
        <Stat
          label="Rejected"
          value={funnel.rejected}
          icon={<XCircle className="size-4" />}
          accent="#FF4D6D"
        />
      </div>

      <ApplicationsBoard
        applications={applications}
        departments={departments}
        members={boardMembers}
      />
    </>
  );
}
