"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Send } from "lucide-react";
import { Button, Card, Chip, Input } from "@/components/ui";
import { useToast } from "@/components/ui/overlays";
import { submitAttempt } from "@/app/actions/trivia";
import { cn } from "@/lib/utils";

interface Question {
  _id: string;
  type: string;
  prompt: string;
  image?: string;
  options: string[];
  points: number;
}

export function QuizRunner({
  slug,
  quiz,
  questions,
  secondsLeft,
}: {
  slug: string;
  quiz: { title: string; description?: string; timeLimitSeconds: number };
  questions: Question[];
  secondsLeft: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [index, setIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, number | string>>({});
  const [left, setLeft] = React.useState(secondsLeft);
  const [submitted, setSubmitted] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const submittedRef = React.useRef(false);

  const submit = React.useCallback(
    (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      startTransition(async () => {
        const res = await submitAttempt(slug, answers);
        if (res.ok) {
          setSubmitted(true);
          if (auto) toast("Time's up — your answers were submitted.", "info");
        } else {
          submittedRef.current = false;
          toast(res.error, "error");
        }
      });
    },
    [answers, slug, toast],
  );

  React.useEffect(() => {
    if (submitted) return;
    const id = setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          clearInterval(id);
          submit(true);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [submit, submitted]);

  if (submitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="p-10 text-center sm:p-14">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950">
            <CheckCircle2 className="size-8" />
          </span>
          <h2 className="mt-6 font-display text-2xl font-extrabold">Submitted</h2>
          <p className="mx-auto mt-3 max-w-sm text-[var(--text-muted)]">
            Your answers are locked in. Scores and the leaderboard go live once the window closes
            and the board publishes results.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard">
              <Button variant="spark">Back to dashboard</Button>
            </Link>
            <Link href="/dashboard/trivia">
              <Button variant="outline">All trivia</Button>
            </Link>
          </div>
        </Card>
      </motion.div>
    );
  }

  const q = questions[index];
  const answered = Object.keys(answers).length;
  const minutes = Math.floor(left / 60);
  const seconds = left % 60;
  const low = left < 60;

  return (
    <div>
      {/* Status bar */}
      <Card className="mb-5 flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="min-w-0">
          <h1 className="truncate font-display text-lg font-bold">{quiz.title}</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {answered} of {questions.length} answered
          </p>
        </div>
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 font-display text-lg font-bold tabular-nums transition-colors",
            low ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40" : "bg-[var(--bg-subtle)]",
          )}
        >
          <Clock className={cn("size-4", low && "animate-pulse")} />
          {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
        </div>
      </Card>

      {/* Progress dots */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {questions.map((item, i) => (
          <button
            key={item._id}
            onClick={() => setIndex(i)}
            aria-label={`Question ${i + 1}`}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i === index
                ? "bg-ax-blue"
                : answers[item._id] !== undefined
                  ? "bg-ax-yellow"
                  : "bg-[var(--bg-subtle)]",
            )}
          />
        ))}
      </div>

      {/* Question */}
      <AnimatePresence mode="wait">
        <motion.div
          key={q._id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <Card className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <Chip>
                Question {index + 1} of {questions.length}
              </Chip>
              <Chip color="#FED501">{q.points} pts</Chip>
            </div>

            <h2 className="mt-5 font-display text-xl font-bold leading-snug sm:text-2xl">
              {q.prompt}
            </h2>

            {q.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={q.image}
                alt=""
                className="mt-5 max-h-64 w-full rounded-xl object-contain"
              />
            )}

            <div className="mt-6">
              {q.type === "short_text" ? (
                <Input
                  value={(answers[q._id] as string) ?? ""}
                  onChange={(e) => setAnswers({ ...answers, [q._id]: e.target.value })}
                  placeholder="Type your answer"
                  autoFocus
                />
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const selected = answers[q._id] === oi;
                    return (
                      <button
                        key={oi}
                        onClick={() => setAnswers({ ...answers, [q._id]: oi })}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all active:scale-[0.99]",
                          selected
                            ? "border-ax-blue bg-ax-blue-50 dark:bg-ax-ink-700"
                            : "border-[var(--border)] hover:border-ax-blue-300 hover:bg-[var(--bg-subtle)]",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold",
                            selected
                              ? "bg-ax-blue text-white"
                              : "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
                          )}
                        >
                          {String.fromCharCode(65 + oi)}
                        </span>
                        <span className="text-sm font-medium">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Nav */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          disabled={index === 0}
          icon={<ArrowLeft className="size-4" />}
          onClick={() => setIndex((i) => i - 1)}
        >
          Back
        </Button>

        {index < questions.length - 1 ? (
          <Button icon={<ArrowRight className="size-4" />} onClick={() => setIndex((i) => i + 1)}>
            Next
          </Button>
        ) : (
          <Button
            variant="spark"
            loading={pending}
            icon={<Send className="size-4" />}
            onClick={() => submit()}
          >
            Submit answers
          </Button>
        )}
      </div>

      {index === questions.length - 1 && answered < questions.length && (
        <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
          {questions.length - answered} question
          {questions.length - answered === 1 ? "" : "s"} still blank — you can submit anyway.
        </p>
      )}
    </div>
  );
}
