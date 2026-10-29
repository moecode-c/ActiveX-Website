import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { TournamentsManager } from "@/components/admin/tournaments-manager";
import { requirePermission } from "@/lib/auth";
import { getAdminTournaments } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Tournaments" };
export const dynamic = "force-dynamic";

export default async function AdminTournamentsPage() {
  await requirePermission("tournaments.manage");
  const tournaments = await getAdminTournaments();

  return (
    <>
      <AdminHeader
        index="08"
        kicker="Competition"
        title="Tournaments & leagues"
        description="Create a competition, add teams, generate the draw, and enter scores. Everything — format, points, tiebreakers — is editable."
      />
      <DemoBanner hasDb={hasDB()} />
      <TournamentsManager tournaments={tournaments} />
    </>
  );
}
