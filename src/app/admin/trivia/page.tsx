import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { TriviaManager } from "@/components/admin/trivia-manager";
import { Card } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getAdminQuizzes } from "@/lib/admin-queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Trivia" };
export const dynamic = "force-dynamic";

export default async function AdminTriviaPage() {
  await requirePermission("trivia.manage");
  const quizzes = await getAdminQuizzes();

  return (
    <>
      <AdminHeader
        index="09"
        kicker="Competition"
        title="Trivia" description="Publish a quiz with an open window. Members answer whenever they like inside it — nothing runs live."
      />
      <DemoBanner hasDb={hasDB()} />

      <Card className="mb-6 p-5">
        <h2 className="font-display text-sm">How a trivia night runs</h2>
        <ol className="mt-3 grid gap-3 text-sm text-[var(--text-muted)] sm:grid-cols-4">
          {[
            ["1", "Build it", "Write the questions, set the window and the time limit."],
            ["2", "Schedule", "It appears on member dashboards with a countdown."],
            ["3", "They answer", "One attempt each, timed, inside the window."],
            ["4", "Publish", "Scores, leaderboard, XP and the Trivia Master badge."],
          ].map(([n, t, d]) => (
            <li key={n} className="bg-[var(--bg-subtle)] p-3">
              <span className="font-display text-lg text-ax-yellow">{n}</span>
              <p className="mt-1 font-medium text-[var(--text)]">{t}</p>
              <p className="mt-0.5 text-xs">{d}</p>
            </li>
          ))}
        </ol>
      </Card>

      <TriviaManager quizzes={quizzes} />
    </>
  );
}
