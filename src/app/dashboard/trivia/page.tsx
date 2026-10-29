import type { Metadata } from "next";
import Link from "next/link";
import { Brain, Trophy } from "lucide-react";
import { Avatar, Button, Card, Chip, EmptyState, TableWrap, Td, Th } from "@/components/ui";
import { Countdown, Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getOpenQuizzes } from "@/lib/queries";
import { getTriviaCup } from "@/app/actions/trivia";
import { connectDB, hasDB } from "@/lib/db";
import { QuizAttempt } from "@/models";
import { formatDate, formatTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Trivia" };
export const dynamic = "force-dynamic";

export default async function DashboardTriviaPage() {
  const session = await requireAuth();
  const [quizzes, cup] = await Promise.all([getOpenQuizzes(), getTriviaCup()]);

  let attempted = new Set<string>();
  if (hasDB()) {
    await connectDB();
    const rows = await QuizAttempt.find({ user: session.sub }).select("quiz").lean();
    attempted = new Set(rows.map((r) => String(r.quiz)));
  }

  const now = Date.now();
  const medals = ["#FED501", "#C0C7D6", "#CD7F32"];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Trivia</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Answer any time inside the window. One attempt each, and finishing faster scores more.
        </p>
      </div>

      <section>
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
          <Brain className="size-4" />
          Trivia nights
        </h2>

        {!quizzes.length ? (
          <EmptyState
            icon={<Brain className="size-6" />}
            title="No trivia scheduled"
            description="The next trivia night will show up here with a countdown."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((q) => {
              const opens = new Date(q.opensAt).getTime();
              const closes = new Date(q.closesAt).getTime();
              const isOpen = now >= opens && now <= closes;
              const published = q.status === "published";
              const done = attempted.has(q._id);

              return (
                <Reveal key={q._id}>
                  <Card className="flex h-full flex-col p-5">
                    <Chip
                      color={published ? "#7C5CD6" : isOpen ? "#4C9F70" : "#FED501"}
                      dot
                    >
                      {published ? "Results out" : isOpen ? "Open now" : "Scheduled"}
                    </Chip>

                    <h3 className="mt-3 font-display text-lg font-bold">{q.title}</h3>
                    <p className="mt-1.5 flex-1 text-sm text-[var(--text-muted)]">
                      {q.description}
                    </p>

                    <dl className="mt-4 space-y-1 text-xs text-[var(--text-muted)]">
                      <div className="flex justify-between">
                        <dt>Window</dt>
                        <dd className="font-medium text-[var(--text)]">
                          {formatDate(q.opensAt)} {formatTime(q.opensAt)} –{" "}
                          {formatTime(q.closesAt)}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt>Time limit</dt>
                        <dd className="font-medium text-[var(--text)]">
                          {Math.round(q.timeLimitSeconds / 60)} min
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4">
                      {published ? (
                        <Link href={`/trivia/${q.slug}`}>
                          <Button variant="outline" className="w-full">
                            See results
                          </Button>
                        </Link>
                      ) : isOpen ? (
                        done ? (
                          <p className="rounded-xl bg-emerald-50 py-2 text-center text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200">
                            Submitted — results after close
                          </p>
                        ) : (
                          <>
                            <Link href={`/trivia/${q.slug}`}>
                              <Button variant="spark" className="w-full">
                                Start quiz
                              </Button>
                            </Link>
                            <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                              Closes in <Countdown to={q.closesAt} compact />
                            </p>
                          </>
                        )
                      ) : (
                        <p className="rounded-xl bg-[var(--bg-subtle)] py-2 text-center text-xs text-[var(--text-muted)]">
                          Opens in <Countdown to={q.opensAt} compact />
                        </p>
                      )}
                    </div>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
          <Trophy className="size-4" />
          Trivia Cup
        </h2>
        <p className="mb-4 text-sm text-[var(--text-muted)]">
          Cumulative scores across every trivia night this season.
        </p>

        {cup.length ? (
          <TableWrap>
            <table className="w-full">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
                <tr>
                  <Th className="w-14">#</Th>
                  <Th>Member</Th>
                  <Th className="text-center">Nights</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {cup.map((row: { rank: number; name: string; avatar: string; total: number; nights: number }) => (
                  <tr
                    key={`${row.rank}-${row.name}`}
                    className="border-b border-[var(--border)] last:border-0"
                  >
                    <Td>
                      <span
                        className="flex size-7 items-center justify-center rounded-lg font-display text-xs font-bold"
                        style={{
                          background: medals[row.rank - 1] ?? "var(--bg-subtle)",
                          color: row.rank <= 3 ? "#0B1033" : "var(--text-muted)",
                        }}
                      >
                        {row.rank}
                      </span>
                    </Td>
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={row.name} src={row.avatar} size={30} />
                        <span className="text-sm font-semibold">{row.name}</span>
                      </span>
                    </Td>
                    <Td className="text-center text-sm tabular-nums">{row.nights}</Td>
                    <Td className="text-right font-display font-bold tabular-nums">
                      {row.total}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <EmptyState
            title="Cup not started"
            description="Standings appear once the first trivia night's results are published."
          />
        )}
      </section>
    </div>
  );
}
