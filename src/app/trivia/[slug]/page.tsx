import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Trophy, XCircle } from "lucide-react";
import { QuizRunner } from "@/components/quiz-runner";
import { SiteHeader } from "@/components/site-header";
import { Avatar, Button, Card, Chip, TableWrap, Td, Th } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { requireAuth } from "@/lib/auth";
import { getQuizResults, startAttempt } from "@/app/actions/trivia";
import { formatDate } from "@/lib/utils";
import type { Role } from "@/lib/constants";

export const metadata: Metadata = { title: "Trivia" };
export const dynamic = "force-dynamic";

export default async function TriviaPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await requireAuth();
  const { slug } = await params;

  const results = await getQuizResults(slug);

  // Results are out — show the leaderboard and the answers.
  if (results) {
    return (
      <Shell session={session}>
        <ResultsView results={results} />
      </Shell>
    );
  }

  const attempt = await startAttempt(slug);

  if (!attempt.ok) {
    return (
      <Shell session={session}>
        <Card className="p-10 text-center sm:p-14">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <Clock className="size-6" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold">Not available</h1>
          <p className="mx-auto mt-3 max-w-sm text-[var(--text-muted)]">{attempt.error}</p>
          <Link href="/dashboard" className="mt-7 inline-block">
            <Button variant="spark">Back to dashboard</Button>
          </Link>
        </Card>
      </Shell>
    );
  }

  return (
    <Shell session={session}>
      <QuizRunner
        slug={slug}
        quiz={attempt.quiz}
        questions={attempt.questions}
        secondsLeft={attempt.secondsLeft}
      />
    </Shell>
  );
}

function Shell({
  session,
  children,
}: {
  session: { name: string; role: Role; avatar?: string };
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-ax-blue"
        >
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        {children}
      </main>
    </div>
  );
}

/* ── Results ───────────────────────────────────────────────── */

interface Results {
  quiz: {
    title: string;
    questions: {
      _id: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      correctText?: string;
      type: string;
      explanation?: string;
    }[];
    resultsPublishedAt: string;
  };
  leaderboard: {
    rank: number;
    name: string;
    avatar: string;
    score: number;
    correctCount: number;
    timeTakenSeconds: number;
  }[];
  mine: {
    score: number;
    correctCount: number;
    rank: number;
    answers: Record<string, number | string>;
  } | null;
}

function ResultsView({ results }: { results: Results }) {
  const { quiz, leaderboard, mine } = results;
  const medals = ["#FED501", "#C0C7D6", "#CD7F32"];

  return (
    <div className="space-y-6">
      <div>
        <Chip color="#7C5CD6" dot>
          Results published
        </Chip>
        <h1 className="mt-3 font-display text-3xl font-extrabold">{quiz.title}</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Published {formatDate(quiz.resultsPublishedAt)}
        </p>
      </div>

      {mine && (
        <Reveal>
          <Card className="relative overflow-hidden">
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(120deg, #203FD7 0%, #162B93 100%)" }}
            />
            <div className="relative grid grid-cols-3 gap-4 p-6 text-center text-white">
              <div>
                <p className="font-display text-3xl font-extrabold">#{mine.rank}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/65">your rank</p>
              </div>
              <div>
                <p className="font-display text-3xl font-extrabold">{mine.score}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/65">points</p>
              </div>
              <div>
                <p className="font-display text-3xl font-extrabold">
                  {mine.correctCount}
                  <span className="text-lg text-white/60">/{quiz.questions.length || "—"}</span>
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/65">correct</p>
              </div>
            </div>
          </Card>
        </Reveal>
      )}

      <Reveal delay={0.05}>
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold">
          <Trophy className="size-4" />
          Leaderboard
        </h2>
        <TableWrap>
          <table className="w-full">
            <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
              <tr>
                <Th className="w-14">#</Th>
                <Th>Member</Th>
                <Th className="hidden sm:table-cell text-center">Correct</Th>
                <Th className="hidden sm:table-cell text-center">Time</Th>
                <Th className="text-right">Score</Th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row) => (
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
                      <span className="truncate text-sm font-semibold">{row.name}</span>
                    </span>
                  </Td>
                  <Td className="hidden sm:table-cell text-center text-sm tabular-nums">
                    {row.correctCount}
                  </Td>
                  <Td className="hidden sm:table-cell text-center text-sm tabular-nums text-[var(--text-muted)]">
                    {Math.floor(row.timeTakenSeconds / 60)}:
                    {String(row.timeTakenSeconds % 60).padStart(2, "0")}
                  </Td>
                  <Td className="text-right font-display font-bold tabular-nums">{row.score}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Reveal>

      {Boolean(quiz.questions.length) && (
        <Reveal delay={0.1}>
          <h2 className="mb-3 font-display text-lg font-bold">The answers</h2>
          <div className="space-y-3">
            {quiz.questions.map((q, i) => {
              const myAnswer = mine?.answers?.[q._id];
              const correct =
                q.type === "short_text"
                  ? String(myAnswer ?? "").trim().toLowerCase() ===
                    (q.correctText ?? "").trim().toLowerCase()
                  : myAnswer === q.correctIndex;

              return (
                <Card key={q._id} className="p-4">
                  <div className="flex items-start gap-3">
                    {mine &&
                      (correct ? (
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 size-5 shrink-0 text-rose-500" />
                      ))}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        {i + 1}. {q.prompt}
                      </p>
                      <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">
                        Correct:{" "}
                        <span className="font-semibold">
                          {q.type === "short_text"
                            ? q.correctText
                            : q.options[q.correctIndex]}
                        </span>
                      </p>
                      {mine && !correct && myAnswer !== undefined && (
                        <p className="mt-1 text-sm text-rose-600 dark:text-rose-300">
                          You said:{" "}
                          {q.type === "short_text"
                            ? String(myAnswer)
                            : q.options[Number(myAnswer)] ?? "—"}
                        </p>
                      )}
                      {q.explanation && (
                        <p className="mt-2 text-xs text-[var(--text-muted)]">{q.explanation}</p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}
