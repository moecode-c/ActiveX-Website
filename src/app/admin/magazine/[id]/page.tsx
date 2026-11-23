import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoBanner } from "@/components/admin/shell";
import { IssueEditor } from "@/components/magazine/editor";
import { requirePermission } from "@/lib/auth";
import { getAdminIssue } from "@/lib/magazine-queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Edit issue" };
export const dynamic = "force-dynamic";

export default async function EditIssuePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("magazine.manage");
  const { id } = await params;
  const issue = await getAdminIssue(id);
  if (!issue) notFound();

  return (
    <>
      <DemoBanner hasDb={hasDB()} />
      {/* Keyed on the save time so a reload after a clash starts clean. */}
      <IssueEditor key={issue.updatedAt} issue={issue} />
    </>
  );
}
