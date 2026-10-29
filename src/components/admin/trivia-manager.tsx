"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Brain,
  CheckCircle2,
  Clock,
  GripVertical,
  Pencil,
  Plus,
  Send,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  EmptyState,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import {
  deleteQuiz,
  publishQuizResults,
  saveQuiz,
  setQuizStatus,
  type QuestionInput,
  type QuizInput,
} from "@/app/actions/trivia";
import { QUESTION_TYPES, TRIVIA_CATEGORIES } from "@/lib/constants";
import { cn, formatDate, formatTime, relativeTime } from "@/lib/utils";
import type { QuizVM } from "@/lib/types";

const STATUS_COLOR: Record<string, string> = {
  draft: "#6B7490",
  scheduled: "#FED501",
  open: "#4C9F70",
  closed: "#E07B39",
  published: "#7C5CD6",
};

const EMPTY_QUESTION: QuestionInput = {
  type: "multiple_choice",
  prompt: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  correctText: "",
  points: 100,
  category: "",
  difficulty: "medium",
  explanation: "",
};

function emptyQuiz(): QuizInput {
  const opens = new Date(Date.now() + 86400000);
  opens.setHours(20, 0, 0, 0);
  const closes = new Date(opens.getTime() + 3 * 3600000);
  return {
    title: "",
    description: "",
    opensAt: toLocal(opens),
    closesAt: toLocal(closes),
    timeLimitSeconds: 600,
    questions: [{ ...EMPTY_QUESTION }],
    shuffleQuestions: true,
    shuffleOptions: true,
    speedBonus: true,
    showAnswersAfterClose: true,
    xpParticipate: 50,
    xpWin: 300,
    status: "draft",
  };
}

export function TriviaManager({ quizzes }: { quizzes: QuizVM[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [editor, setEditor] = React.useState<{ open: boolean; id?: string }>({ open: false });
  const [form, setForm] = React.useState<QuizInput>(emptyQuiz());
  const [deleting, setDeleting] = React.useState<QuizVM | null>(null);
  const [publishing, setPublishing] = React.useState<QuizVM | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        setEditor({ open: false });
        setDeleting(null);
        setPublishing(null);
        router.refresh();
      } else toast(res.error ?? "Something went wrong.", "error");
    });

  function openEdit(q: QuizVM) {
    setForm({
      title: q.title,
      description: q.description ?? "",
      opensAt: toLocal(new Date(q.opensAt)),
      closesAt: toLocal(new Date(q.closesAt)),
      timeLimitSeconds: q.timeLimitSeconds,
      questions: ((q.questions as QuestionInput[]) ?? []).length
        ? (q.questions as QuestionInput[])
        : [{ ...EMPTY_QUESTION }],
      shuffleQuestions: true,
      shuffleOptions: true,
      speedBonus: true,
      showAnswersAfterClose: true,
      xpParticipate: q.xpParticipate ?? 50,
      xpWin: q.xpWin ?? 300,
      status: q.status,
    });
    setEditor({ open: true, id: q._id });
  }

  const now = Date.now();

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button
          variant="spark"
          icon={<Plus className="size-4" />}
          onClick={() => {
            setForm(emptyQuiz());
            setEditor({ open: true });
          }}
        >
          New trivia night
        </Button>
      </div>

      {!quizzes.length ? (
        <EmptyState
          icon={<Brain className="size-6" />}
          title="No trivia yet"
          description="Build a quiz, set the window, and publish results once it closes."
          action={
            <Button
              variant="spark"
              icon={<Plus className="size-4" />}
              onClick={() => {
                setForm(emptyQuiz());
                setEditor({ open: true });
              }}
            >
              New trivia night
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((q) => {
            const opens = new Date(q.opensAt).getTime();
            const closes = new Date(q.closesAt).getTime();
            const isOpen = now >= opens && now <= closes;
            const hasClosed = now > closes;

            return (
              <Card key={q._id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Chip color={STATUS_COLOR[q.status]} dot>
                    {isOpen && q.status !== "published" ? "open now" : q.status}
                  </Chip>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(q)}
                      title="Edit"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleting(q)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold">{q.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">
                  {q.description || "No description."}
                </p>

                <dl className="mt-4 space-y-1.5 text-xs text-[var(--text-muted)]">
                  <div className="flex justify-between">
                    <dt>Opens</dt>
                    <dd className="font-medium text-[var(--text)]">
                      {formatDate(q.opensAt)} {formatTime(q.opensAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Closes</dt>
                    <dd className="font-medium text-[var(--text)]">
                      {formatDate(q.closesAt)} {formatTime(q.closesAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Questions</dt>
                    <dd className="font-medium text-[var(--text)]">{q.questionCount ?? 0}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Time limit</dt>
                    <dd className="font-medium text-[var(--text)]">
                      {Math.round(q.timeLimitSeconds / 60)} min
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  {q.status === "published" ? (
                    <p className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <CheckCircle2 className="size-3.5" />
                      Results published
                    </p>
                  ) : hasClosed ? (
                    <Button
                      variant="spark"
                      className="w-full"
                      icon={<Trophy className="size-4" />}
                      onClick={() => setPublishing(q)}
                    >
                      Publish results
                    </Button>
                  ) : q.status === "draft" ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      loading={pending}
                      icon={<Send className="size-4" />}
                      onClick={() => run(() => setQuizStatus(q._id, "scheduled"))}
                    >
                      Schedule it
                    </Button>
                  ) : (
                    <p className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] py-2 text-xs text-[var(--text-muted)]">
                      <Clock className="size-3.5" />
                      {isOpen ? "Members can answer now" : `Opens ${relativeTime(q.opensAt)}`}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <QuizEditor
        open={editor.open}
        id={editor.id}
        form={form}
        setForm={setForm}
        pending={pending}
        onClose={() => setEditor({ open: false })}
        onSave={() => run(() => saveQuiz({ ...form, id: editor.id }))}
      />

      <ConfirmDialog
        open={Boolean(publishing)}
        onClose={() => setPublishing(null)}
        title={`Publish results for "${publishing?.title}"?`}
        message="Every submitted attempt is scored with the speed bonus, the leaderboard goes live, XP is paid out, and the winner gets Trivia Master. This can only be done once."
        confirmLabel="Publish results"
        loading={pending}
        onConfirm={() => run(() => publishQuizResults(publishing!._id))}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete "${deleting?.title}"?`}
        message="Every attempt members have submitted is deleted too."
        confirmLabel="Delete"
        danger
        loading={pending}
        onConfirm={() => run(() => deleteQuiz(deleting!._id))}
      />
    </>
  );
}

/* ── Editor ────────────────────────────────────────────────── */

function QuizEditor({
  open,
  id,
  form,
  setForm,
  pending,
  onClose,
  onSave,
}: {
  open: boolean;
  id?: string;
  form: QuizInput;
  setForm: (q: QuizInput) => void;
  pending: boolean;
  onClose: () => void;
  onSave: () => void;
}) {
  function updateQuestion(i: number, patch: Partial<QuestionInput>) {
    setForm({
      ...form,
      questions: form.questions.map((q, j) => (i === j ? { ...q, ...patch } : q)),
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={id ? "Edit trivia night" : "New trivia night"}
      description="Members answer any time inside the window. Nothing is live — results are published after it closes."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="spark"
            loading={pending}
            disabled={!form.title.trim() || !form.questions.length}
            onClick={onSave}
          >
            {id ? "Save" : "Create quiz"}
          </Button>
        </>
      }
    >
      <div className="grid gap-x-5 sm:grid-cols-2">
        <Field label="Title" required className="sm:col-span-2">
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Trivia Night #4"
          />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Club history, the Olympics, and a few curveballs."
          />
        </Field>

        <Field label="Opens at" required>
          <Input
            type="datetime-local"
            value={form.opensAt}
            onChange={(e) => setForm({ ...form, opensAt: e.target.value })}
          />
        </Field>
        <Field label="Closes at" required>
          <Input
            type="datetime-local"
            value={form.closesAt}
            onChange={(e) => setForm({ ...form, closesAt: e.target.value })}
          />
        </Field>

        <Field label="Time limit per attempt" hint="In minutes.">
          <Input
            type="number"
            min={1}
            value={Math.round(form.timeLimitSeconds / 60)}
            onChange={(e) =>
              setForm({ ...form, timeLimitSeconds: Math.max(1, Number(e.target.value)) * 60 })
            }
          />
        </Field>
        <div className="grid grid-cols-2 gap-x-4">
          <Field label="XP for taking part">
            <Input
              type="number"
              value={form.xpParticipate}
              onChange={(e) => setForm({ ...form, xpParticipate: Number(e.target.value) })}
            />
          </Field>
          <Field label="XP for winning">
            <Input
              type="number"
              value={form.xpWin}
              onChange={(e) => setForm({ ...form, xpWin: Number(e.target.value) })}
            />
          </Field>
        </div>

        <div className="space-y-2.5 sm:col-span-2">
          <Checkbox
            checked={form.speedBonus}
            onChange={(e) => setForm({ ...form, speedBonus: e.target.checked })}
            label="Speed bonus — finishing faster scores up to 50% more"
          />
          <Checkbox
            checked={form.shuffleQuestions}
            onChange={(e) => setForm({ ...form, shuffleQuestions: e.target.checked })}
            label="Shuffle question order per member"
          />
          <Checkbox
            checked={form.shuffleOptions}
            onChange={(e) => setForm({ ...form, shuffleOptions: e.target.checked })}
            label="Shuffle answer order per member"
          />
          <Checkbox
            checked={form.showAnswersAfterClose}
            onChange={(e) => setForm({ ...form, showAnswersAfterClose: e.target.checked })}
            label="Show the correct answers once results are published"
          />
        </div>
      </div>

      {/* Questions */}
      <div className="mt-6 border-t border-[var(--border)] pt-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display font-bold">Questions ({form.questions.length})</h3>
          <Button
            variant="outline"
            size="sm"
            icon={<Plus className="size-3.5" />}
            onClick={() => setForm({ ...form, questions: [...form.questions, { ...EMPTY_QUESTION }] })}
          >
            Add question
          </Button>
        </div>

        <div className="space-y-4">
          {form.questions.map((q, i) => (
            <Card key={i} className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-bold">
                  <GripVertical className="size-4 text-[var(--text-muted)]" />
                  Question {i + 1}
                </span>
                {form.questions.length > 1 && (
                  <button
                    onClick={() =>
                      setForm({ ...form, questions: form.questions.filter((_, j) => j !== i) })
                    }
                    aria-label={`Remove question ${i + 1}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="grid gap-x-4 sm:grid-cols-4">
                <Field label="Type">
                  <Select
                    value={q.type}
                    onChange={(e) => {
                      const type = e.target.value;
                      updateQuestion(i, {
                        type,
                        options:
                          type === "true_false"
                            ? ["True", "False"]
                            : type === "short_text"
                              ? []
                              : q.options.length
                                ? q.options
                                : ["", "", "", ""],
                        correctIndex: 0,
                      });
                    }}
                  >
                    {QUESTION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replace(/_/g, " ")}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Category">
                  <Select
                    value={q.category}
                    onChange={(e) => updateQuestion(i, { category: e.target.value })}
                  >
                    <option value="">None</option>
                    {TRIVIA_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Difficulty">
                  <Select
                    value={q.difficulty}
                    onChange={(e) => updateQuestion(i, { difficulty: e.target.value })}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </Select>
                </Field>
                <Field label="Points">
                  <Input
                    type="number"
                    value={q.points}
                    onChange={(e) => updateQuestion(i, { points: Number(e.target.value) })}
                  />
                </Field>
              </div>

              <Field label="Question" required>
                <Textarea
                  value={q.prompt}
                  onChange={(e) => updateQuestion(i, { prompt: e.target.value })}
                  placeholder="Which country has won the most Olympic gold medals in swimming?"
                  className="min-h-16"
                />
              </Field>

              {q.type === "image" && (
                <Field label="Image URL">
                  <Input
                    value={q.image ?? ""}
                    onChange={(e) => updateQuestion(i, { image: e.target.value })}
                    placeholder="https://…"
                  />
                </Field>
              )}

              {q.type === "short_text" ? (
                <Field label="Correct answer" required hint="Matched case-insensitively.">
                  <Input
                    value={q.correctText ?? ""}
                    onChange={(e) => updateQuestion(i, { correctText: e.target.value })}
                  />
                </Field>
              ) : (
                <Field label="Options" required hint="Click the circle to mark the correct one.">
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => updateQuestion(i, { correctIndex: oi })}
                          aria-label={`Mark option ${oi + 1} correct`}
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                            q.correctIndex === oi
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-[var(--border-strong)] hover:border-emerald-400",
                          )}
                        >
                          {q.correctIndex === oi && <CheckCircle2 className="size-3.5" />}
                        </button>
                        <Input
                          value={opt}
                          disabled={q.type === "true_false"}
                          onChange={(e) =>
                            updateQuestion(i, {
                              options: q.options.map((o, j) => (j === oi ? e.target.value : o)),
                            })
                          }
                          placeholder={`Option ${oi + 1}`}
                        />
                        {q.type === "multiple_choice" && q.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(i, {
                                options: q.options.filter((_, j) => j !== oi),
                                correctIndex: q.correctIndex > oi ? q.correctIndex - 1 : q.correctIndex,
                              })
                            }
                            aria-label="Remove option"
                            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-600"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {q.type === "multiple_choice" && q.options.length < 6 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Plus className="size-3.5" />}
                        onClick={() => updateQuestion(i, { options: [...q.options, ""] })}
                      >
                        Add option
                      </Button>
                    )}
                  </div>
                </Field>
              )}

              <Field label="Explanation" hint="Shown with the answers after results are published.">
                <Input
                  value={q.explanation ?? ""}
                  onChange={(e) => updateQuestion(i, { explanation: e.target.value })}
                />
              </Field>
            </Card>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function toLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
