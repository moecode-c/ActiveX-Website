import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { GamificationManager } from "@/components/admin/gamification-manager";
import { requirePermission } from "@/lib/auth";
import { getMembers } from "@/lib/admin-queries";
import { getActiveSeason, getBadgesWithHolders, getSettings } from "@/lib/queries";
import { hasDB } from "@/lib/db";
import { roleHas } from "@/lib/constants";
import type { BadgeVM } from "@/lib/types";

export const metadata: Metadata = { title: "Gamification" };
export const dynamic = "force-dynamic";

export default async function AdminGamificationPage() {
  const session = await requirePermission("xp.award");
  const [settings, badges, members, season] = await Promise.all([
    getSettings(),
    getBadgesWithHolders(),
    getMembers(),
    getActiveSeason(),
  ]);

  return (
    <>
      <AdminHeader
        index="10"
        kicker="Competition"
        title="Gamification"
        description="XP values, level thresholds, badge awards and season rollovers."
      />
      <DemoBanner hasDb={hasDB()} />
      <GamificationManager
        xpRules={settings.xpRules}
        levels={settings.levels}
        badges={badges as unknown as BadgeVM[]}
        members={members}
        canEditRules={roleHas(session.role, "xp.rules")}
        canManageBadges={roleHas(session.role, "badges.manage")}
        canManageSeasons={roleHas(session.role, "seasons.manage")}
        activeSeason={season ? { name: season.name, startsAt: season.startsAt } : null}
      />
    </>
  );
}
