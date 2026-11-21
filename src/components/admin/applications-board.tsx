"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Clock,
  Download,
  Dumbbell,
  FileText,
  GraduationCap,
  LayoutGrid,
  Mail,
  MessageSquare,
  Pause,
  Phone,
  Rows3,
  Search,
  Star,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Input,
  Select,
  Tabs,
  TableWrap,
  Td,
  Textarea,
  Th,
} from "@/components/ui";
import { Modal, useToast } from "@/components/ui/overlays";
import {
  addApplicationComment,
  decideApplication,
  updateApplicationReview,
} from "@/app/actions/applications";
import {
  APPLICATION_STAGES,
  APPLICATION_STAGE_LABEL,
  SPORT_LEVELS,
  DELEGATE,
  type ApplicationStage,
} from "@/lib/constants";
import { cn, formatDate, relativeTime } from "@/lib/utils";
import type { ApplicationRowVM } from "@/lib/admin-queries";
import type { DepartmentVM } from "@/lib/types";

/** Select value standing in for "no department — accept them as a delegate". */
const AS_DELEGATE = "__delegate";

const DECISION_STYLE: Record<string, { color: string; label: string; icon: React.ElementType }> = {
  pending: { color: "#FED501", label: "Pending", icon: Pause },
  accepted: { color: "#4C9F70", label: "Accepted", icon: Check },
  rejected: { color: "#FF4D6D", label: "Rejected", icon: X },
};

export function ApplicationsBoard({
  applications,
  departments,
  members,
}: {
  applications: ApplicationRowVM[];
  departments: DepartmentVM[];
  members: { _id: string; name: string }[];
}) {
  const [view, setView] = React.useState<"board" | "table">("board");
  const [decision, setDecision] = React.useState("pending");
  const [q, setQ] = React.useState("");
  const [deptFilter, setDeptFilter] = React.useState("all");
  const [selected, setSelected] = React.useState<ApplicationRowVM | null>(null);

  const deptName = React.useMemo(
    () => new Map(departments.map((d) => [d._id, d])),
    [departments],
  );

  const counts = React.useMemo(
    () => ({
      pending: applications.filter((a) => a.decision === "pending").length,
      accepted: applications.filter((a) => a.decision === "accepted").length,
      rejected: applications.filter((a) => a.decision === "rejected").length,
      all: applications.length,
    }),
    [applications],
  );

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return applications.filter((a) => {
      if (decision !== "all" && a.decision !== decision) return false;
      if (deptFilter !== "all" && a.choice1 !== deptFilter && a.assignedDepartment !== deptFilter)
        return false;
      if (term) {
        const hay = `${a.name} ${a.email} ${a.studentId} ${a.reference} ${a.faculty}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [applications, decision, deptFilter, q]);

  async function exportCsv() {
    const { exportApplicationsCsv } = await import("@/app/actions/applications");
    const csv = await exportApplicationsCsv();
    if (!csv) return;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `activex-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* Controls */}
      <div className="mb-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[
              { key: "pending", label: "Pending", count: counts.pending },
              { key: "accepted", label: "Accepted", count: counts.accepted },
              { key: "rejected", label: "Rejected", count: counts.rejected },
              { key: "all", label: "All", count: counts.all },
            ]}
            active={decision}
            onChange={setDecision}
          />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setView(view === "board" ? "table" : "board")}
              className="ax-cut-sm inline-flex size-9 items-center justify-center border-2 border-[var(--border)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
              aria-label={view === "board" ? "Switch to table" : "Switch to board"}
            >
              {view === "board" ? <Rows3 className="size-4" /> : <LayoutGrid className="size-4" />}
            </button>
            <Button variant="outline" size="sm" icon={<Download className="size-3.5" />} onClick={exportCsv}>
              Export CSV
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Name, email, student ID, reference…" className="pl-9"
            />
          </div>
          <Select
            value={deptFilter}
            aria-label="Filter by department"
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-auto min-w-44"
          >
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No applications here" description="Try a different filter, or wait for the next submissions to land."
        />
      ) : view === "board" ? (
        <div className="no-scrollbar grid gap-5 overflow-x-auto lg:grid-cols-4">
          {APPLICATION_STAGES.map((stage, i) => {
            const items = filtered.filter((a) => a.stage === stage);
            return (
              <div key={stage} className="min-w-64">
                {/* the stage is a numbered heading, as on the public sections */}
                <div className="mb-4 flex items-end gap-2.5 border-b-2 border-[var(--border)] pb-2">
                  <span className="ax-figure text-xl text-[var(--text-muted)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="min-w-0 flex-1 truncate font-display text-xl leading-none">
                    {APPLICATION_STAGE_LABEL[stage]}
                  </h3>
                  <span className="ax-figure text-xl text-[var(--text-muted)]">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {items.map((a) => (
                    <ApplicantCard
                      key={a._id}
                      app={a}
                      department={deptName.get(a.choice1 ?? "")}
                      onClick={() => setSelected(a)}
                    />
                  ))}
                  {!items.length && (
                    <div className="ax-label border-2 border-dashed border-[var(--border-soft)] p-5 text-center text-[9px] text-[var(--text-muted)]">
                      Empty
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <TableWrap>
          <table className="w-full">
            <thead className="border-b-2 border-[var(--border)] bg-[var(--bg-subtle)]">
              <tr>
                <Th>Applicant</Th>
                <Th className="hidden md:table-cell">Choice</Th>
                <Th className="hidden lg:table-cell">Sport</Th>
                <Th className="hidden sm:table-cell">Stage</Th>
                <Th>Rating</Th>
                <Th>Decision</Th>
                <Th className="hidden xl:table-cell">Applied</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const d = DECISION_STYLE[a.decision];
                return (
                  <tr
                    key={a._id}
                    onClick={() => setSelected(a)}
                    className="cursor-pointer border-b-2 border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--bg-subtle)]"
                  >
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={a.name} size={32} />
                        <span className="min-w-0">
                          <span className="block truncate font-condensed text-base font-semibold leading-tight">
                            {a.name}
                          </span>
                          <span className="ax-label mt-1 block truncate text-[9px] text-[var(--text-muted)]">
                            {a.reference} · {a.studentId}
                          </span>
                        </span>
                      </span>
                    </Td>
                    <Td className="hidden md:table-cell">
                      {deptName.get(a.choice1 ?? "") && (
                        <Chip color={deptName.get(a.choice1 ?? "")?.color}>
                          {deptName.get(a.choice1 ?? "")?.name}
                        </Chip>
                      )}
                    </Td>
                    <Td className="hidden lg:table-cell text-xs">
                      {a.sportBackground?.hasPracticed ? (
                        <span className="text-[var(--text)]">
                          {a.sportBackground.sports.slice(0, 2).join(", ")}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">None</span>
                      )}
                    </Td>
                    <Td className="hidden sm:table-cell">
                      <Chip>{APPLICATION_STAGE_LABEL[a.stage as ApplicationStage] ?? a.stage}</Chip>
                    </Td>
                    <Td>
                      {a.overallRating ? (
                        <span className="ax-figure flex items-center gap-1.5 text-lg">
                          <Star className="size-3.5 fill-ax-yellow text-ax-yellow-600" />
                          {a.overallRating}
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                      )}
                    </Td>
                    <Td>
                      <Chip color={d.color} dot>
                        {d.label}
                      </Chip>
                    </Td>
                    <Td className="hidden xl:table-cell text-xs text-[var(--text-muted)]">
                      {formatDate(a.createdAt)}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}

      <ApplicantDrawer
        app={selected}
        departments={departments}
        members={members}
        onClose={() => setSelected(null)}
      />
    </>
  );
}

/* ── Card ──────────────────────────────────────────────────── */

function ApplicantCard({
  app,
  department,
  onClick,
}: {
  app: ApplicationRowVM;
  department?: DepartmentVM;
  onClick: () => void;
}) {
  const d = DECISION_STYLE[app.decision];
  return (
    <motion.button
      layout
      onClick={onClick}
      className="w-full text-left" whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="relative overflow-hidden p-3.5 pl-5 transition-shadow hover:shadow-[5px_5px_0_0_var(--edge)]">
        {/* the decision reads off the rail, not a dot */}
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-2"
          style={{ background: d.color }}
          title={d.label}
        />
        <div className="flex items-start gap-2.5">
          <Avatar name={app.name} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg leading-none">{app.name}</p>
            <p className="ax-label mt-1.5 truncate text-[9px] text-[var(--text-muted)]">
              {app.faculty || app.studentId}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {department && <Chip color={department.color}>{department.name}</Chip>}
          {app.sportBackground?.hasPracticed && (
            <Chip color="#4C9F70">
              <Dumbbell className="size-3" />
              {app.sportBackground.sports[0] ?? "Sport"}
            </Chip>
          )}
          {app.tags?.map((t) => (
            <Chip key={t} color="#7C5CD6">
              {t}
            </Chip>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t-2 border-[var(--border)] pt-2.5">
          <span className="ax-label text-[9px] text-[var(--text-muted)]">
            {relativeTime(app.createdAt)}
          </span>
          <span className="flex items-center gap-3">
            {Boolean(app.comments?.length) && (
              <span className="ax-figure flex items-center gap-1 text-sm text-[var(--text-muted)]">
                <MessageSquare className="size-3" />
                {app.comments.length}
              </span>
            )}
            {Boolean(app.overallRating) && (
              <span className="ax-figure flex items-center gap-1 text-base">
                <Star className="size-3 fill-ax-yellow text-ax-yellow-600" />
                {app.overallRating}
              </span>
            )}
          </span>
        </div>
      </Card>
    </motion.button>
  );
}

/* ── Drawer ────────────────────────────────────────────────── */

function ApplicantDrawer({
  app,
  departments,
  members,
  onClose,
}: {
  app: ApplicationRowVM | null;
  departments: DepartmentVM[];
  members: { _id: string; name: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [tab, setTab] = React.useState("application");
  const [comment, setComment] = React.useState("");
  const [rejectOpen, setRejectOpen] = React.useState(false);
  const [rejectReason, setRejectReason] = React.useState("");

  const [review, setReview] = React.useState({
    stage: "new",
    reviewer: "",
    interviewAt: "",
    interviewNotes: "",
    scoreCommunication: 0,
    scoreCommitment: 0,
    scoreSkills: 0,
    scoreCultureFit: 0,
    assignedDepartment: "",
    tags: [] as string[],
  });

  React.useEffect(() => {
    if (!app) return;
    setTab("application");
    setReview({
      stage: app.stage,
      reviewer: app.reviewer ?? "",
      interviewAt: app.interviewAt ? new Date(app.interviewAt).toISOString().slice(0, 16) : "",
      interviewNotes: app.interviewNotes ?? "",
      scoreCommunication: app.scoreCommunication ?? 0,
      scoreCommitment: app.scoreCommitment ?? 0,
      scoreSkills: app.scoreSkills ?? 0,
      scoreCultureFit: app.scoreCultureFit ?? 0,
      assignedDepartment:
        app.acceptedAs === "delegate"
          ? AS_DELEGATE
          : (app.assignedDepartment ?? app.choice1 ?? ""),
      tags: app.tags ?? [],
    });
  }, [app]);

  if (!app) return null;

  const acceptAsDelegate = review.assignedDepartment === AS_DELEGATE;

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        router.refresh();
      } else {
        toast(res.error ?? "Something went wrong.", "error");
      }
    });

  const scores = [
    review.scoreCommunication,
    review.scoreCommitment,
    review.scoreSkills,
    review.scoreCultureFit,
  ].filter((n) => n > 0);
  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—";

  const deptOf = (id: string | null) => departments.find((d) => d._id === id);
  const sportLevel = SPORT_LEVELS.find((l) => l.key === app.sportBackground?.level)?.label;

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-100 flex justify-end">
          <motion.div
            className="absolute inset-0 bg-ax-ink/55 backdrop-blur-sm" initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="relative flex h-full w-full max-w-2xl flex-col border-l-2 border-[var(--border)] bg-[var(--bg-elevated)]" initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b-2 border-[var(--border)] p-5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={app.name} size={48} />
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg">{app.name}</h2>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {app.reference} · applied {relativeTime(app.createdAt)}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close" className="p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="border-b-2 border-[var(--border)] px-5 py-3">
              <Tabs
                tabs={[
                  { key: "application", label: "Application" },
                  { key: "review", label: "Review" },
                  { key: "notes", label: "Notes", count: app.comments?.length },
                ]}
                active={tab}
                onChange={setTab}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {tab === "application" && (
                <div className="space-y-6">
                  <Section title="Contact" icon={UserIcon}>
                    <InfoGrid
                      rows={[
                        { label: "Email", value: app.email, icon: Mail },
                        { label: "Phone", value: app.phone, icon: Phone },
                        { label: "Student ID", value: app.studentId },
                        { label: "Gender", value: app.gender || "—" },
                      ]}
                    />
                  </Section>

                  <Section title="Academic" icon={GraduationCap}>
                    <InfoGrid
                      rows={[
                        { label: "Faculty", value: app.faculty || "—" },
                        { label: "Major", value: app.major || "—" },
                        { label: "Year", value: app.academicYear || "—" },
                        { label: "Hours/week", value: `${app.hoursPerWeek}h` },
                      ]}
                    />
                  </Section>

                  <Section title="Department preference">
                    <div className="flex flex-wrap items-center gap-2">
                      {[app.choice1, app.choice2, app.choice3].map((c, i) => {
                        const d = deptOf(c);
                        if (!d) return null;
                        return (
                          <span key={i} className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-[var(--text-muted)]">
                              {i + 1}.
                            </span>
                            <Chip color={d.color}>{d.name}</Chip>
                          </span>
                        );
                      })}
                    </div>
                    <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                      {app.openToOther
                        ? "Open to a different department."
                        : "Only wants their listed choices."}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {app.openToDelegate
                        ? `Would join as a ${DELEGATE.singular.toLowerCase()} if no department has room.`
                        : "Would rather not join without a department."}
                    </p>
                  </Section>

                  <Section title="Sport background" icon={Dumbbell}>
                    {app.sportBackground?.hasPracticed ? (
                      <>
                        <Chip color="#4C9F70" dot className="mb-3">
                          Has practised sport
                        </Chip>
                        <InfoGrid
                          rows={[
                            { label: "Sports", value: app.sportBackground.sports.join(", ") || "—" },
                            { label: "Level", value: sportLevel ?? "—" },
                            {
                              label: "Experience",
                              value: `${app.sportBackground.yearsExperience} years`,
                            },
                            {
                              label: "Still playing",
                              value: app.sportBackground.stillPracticing ? "Yes" : "No",
                            },
                          ]}
                        />
                        {app.sportBackground.achievements && (
                          <p className="mt-3 flex items-start gap-2 bg-[var(--bg-subtle)] p-3 text-sm">
                            <Trophy className="mt-0.5 size-4 shrink-0 text-ax-yellow-600" />
                            {app.sportBackground.achievements}
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <Chip className="mb-3">No sport background</Chip>
                        {Boolean(app.sportBackground?.interestedIn?.length) && (
                          <p className="text-sm text-[var(--text-muted)]">
                            Wants to try: {app.sportBackground.interestedIn.join(", ")}
                          </p>
                        )}
                      </>
                    )}
                  </Section>

                  {Boolean(app.skills?.length) && (
                    <Section title="Skills">
                      <div className="flex flex-wrap gap-1.5">
                        {app.skills.map((s) => (
                          <Chip key={s}>{s}</Chip>
                        ))}
                      </div>
                    </Section>
                  )}

                  {app.previousExperience && (
                    <Section title="Previous experience">
                      <p className="whitespace-pre-line text-sm text-[var(--text-muted)]">
                        {app.previousExperience}
                      </p>
                    </Section>
                  )}

                  <Section title="Why ActiveX">
                    <p className="whitespace-pre-line text-sm text-[var(--text-muted)]">
                      {app.whyActiveX}
                    </p>
                    {app.whyDepartment && (
                      <p className="mt-3 whitespace-pre-line text-sm text-[var(--text-muted)]">
                        <span className="font-medium text-[var(--text)]">On the department: </span>
                        {app.whyDepartment}
                      </p>
                    )}
                  </Section>

                  {Boolean(app.availability?.length) && (
                    <Section title="Availability">
                      <div className="flex flex-wrap gap-1.5">
                        {app.availability.map((a) => (
                          <Chip key={a}>{a}</Chip>
                        ))}
                      </div>
                    </Section>
                  )}

                  {(app.portfolioUrl || app.cvUrl) && (
                    <Section title="Links">
                      <div className="flex flex-wrap gap-2">
                        {app.portfolioUrl && (
                          <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" size="sm">
                              Portfolio
                            </Button>
                          </a>
                        )}
                        {app.cvUrl && (
                          <a href={app.cvUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" size="sm">
                              CV
                            </Button>
                          </a>
                        )}
                      </div>
                    </Section>
                  )}

                  <p className="text-xs text-[var(--text-muted)]">
                    Heard about us via {app.heardFrom || "—"}.
                  </p>
                </div>
              )}

              {tab === "review" && (
                <div>
                  <div className="mb-5 flex items-center justify-between bg-[var(--bg-subtle)] p-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                        Overall rating
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 font-display text-2xl">
                        <Star className="size-5 fill-ax-yellow text-ax-yellow" />
                        {avg}
                      </p>
                    </div>
                    <p className="max-w-48 text-right text-xs text-[var(--text-muted)]">
                      Averages the four scores below.
                    </p>
                  </div>

                  <div className="grid gap-x-4 sm:grid-cols-2">
                    <Field label="Stage" required>
                      <Select
                        value={review.stage}
                        onChange={(e) => setReview({ ...review, stage: e.target.value })}
                      >
                        {APPLICATION_STAGES.map((s) => (
                          <option key={s} value={s}>
                            {APPLICATION_STAGE_LABEL[s]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Assigned reviewer">
                      <Select
                        value={review.reviewer}
                        onChange={(e) => setReview({ ...review, reviewer: e.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {members.map((m) => (
                          <option key={m._id} value={m._id}>
                            {m.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Interview date & time">
                      <Input
                        type="datetime-local" value={review.interviewAt}
                        onChange={(e) => setReview({ ...review, interviewAt: e.target.value })}
                      />
                    </Field>
                    <Field label="Where they land">
                      <Select
                        value={review.assignedDepartment}
                        onChange={(e) =>
                          setReview({ ...review, assignedDepartment: e.target.value })
                        }
                      >
                        <option value="">Pick one…</option>
                        {departments.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name}
                            {d._id === app.choice1 ? " (their 1st choice)" : ""}
                          </option>
                        ))}
                        <option value={AS_DELEGATE}>
                          {DELEGATE.singular} — no department
                          {app.openToDelegate === false ? " (they opted out)" : ""}
                        </option>
                      </Select>
                    </Field>
                  </div>

                  <p className="mb-2 mt-2 text-sm font-medium">Interview scores</p>
                  <div className="space-y-3">
                    {(
                      [
                        ["scoreCommunication", "Communication"],
                        ["scoreCommitment", "Commitment"],
                        ["scoreSkills", "Relevant skills"],
                        ["scoreCultureFit", "Culture fit"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key} className="flex items-center justify-between gap-4">
                        <span className="text-sm">{label}</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button" onClick={() => setReview({ ...review, [key]: n })}
                              aria-label={`${label} ${n}`}
                              className="p-0.5 transition-transform active:scale-90"
                            >
                              <Star
                                className={cn("size-5",
                                  review[key] >= n
                                    ? "fill-ax-yellow text-ax-yellow"
                                    : "text-[var(--border)]",
                                )}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Field label="Interview notes" className="mt-5">
                    <Textarea
                      value={review.interviewNotes}
                      onChange={(e) => setReview({ ...review, interviewNotes: e.target.value })}
                      placeholder="How did the interview go?" className="min-h-32"
                    />
                  </Field>

                  <Button
                    className="w-full" loading={pending}
                    onClick={() =>
                      run(() =>
                        updateApplicationReview(app._id, {
                          ...review,
                          reviewer: review.reviewer || null,
                          interviewAt: review.interviewAt || null,
                          // The delegate track is not a department, so it is
                          // stored as the absence of one.
                          assignedDepartment: acceptAsDelegate
                            ? null
                            : review.assignedDepartment || null,
                        }),
                      )
                    }
                  >
                    Save review
                  </Button>
                </div>
              )}

              {tab === "notes" && (
                <div>
                  <div className="space-y-3">
                    {app.comments?.length ? (
                      app.comments.map((c, i) => (
                        <Card key={c._id ?? i} className="p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold">
                              {typeof c.author === "string" ? "Board member" : c.author?.name}
                            </p>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {relativeTime(c.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-line text-sm text-[var(--text-muted)]">
                            {c.body}
                          </p>
                        </Card>
                      ))
                    ) : (
                      <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                        No notes yet. These stay private to the board.
                      </p>
                    )}
                  </div>

                  <div className="mt-5">
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Add a private note for the board…"
                    />
                    <Button
                      className="mt-2.5 w-full" variant="outline" loading={pending}
                      disabled={!comment.trim()}
                      icon={<MessageSquare className="size-4" />}
                      onClick={() =>
                        run(async () => {
                          const res = await addApplicationComment(app._id, comment);
                          if (res.ok) setComment("");
                          return res;
                        })
                      }
                    >
                      Post note
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Decision bar */}
            <div className="border-t-2 border-[var(--border)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs text-[var(--text-muted)]">Current decision</span>
                <Chip color={DECISION_STYLE[app.decision].color} dot>
                  {DECISION_STYLE[app.decision].label}
                </Chip>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="danger" className="flex-1" disabled={pending}
                  icon={<X className="size-4" />}
                  onClick={() => setRejectOpen(true)}
                >
                  Reject
                </Button>
                <Button
                  variant="outline" className="flex-1" loading={pending}
                  icon={<Clock className="size-4" />}
                  onClick={() => run(() => decideApplication(app._id, "pending"))}
                >
                  Pending
                </Button>
                <Button
                  variant="spark" className="flex-1" loading={pending}
                  icon={<Check className="size-4" />}
                  onClick={() =>
                    run(() =>
                      decideApplication(
                        app._id,
                        "accepted",
                        "",
                        acceptAsDelegate
                          ? undefined
                          : review.assignedDepartment || app.choice1 || undefined,
                        acceptAsDelegate ? "delegate" : "department",
                      ),
                    )
                  }
                >
                  Accept{acceptAsDelegate ? " as delegate" : ""}
                </Button>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-[var(--text-muted)]">
                {acceptAsDelegate
                  ? "They join the club with full access to its resources, and no department."
                  : "Accepting activates their account with the password they chose when applying."}
              </p>
            </div>
          </motion.aside>
        </div>
      </AnimatePresence>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject ${app.name}?`}
        description="The reason is for your records only — nothing is sent to the applicant." size="sm" footer={
          <>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger" loading={pending}
              disabled={!rejectReason.trim()}
              onClick={() =>
                run(async () => {
                  const res = await decideApplication(app._id, "rejected", rejectReason);
                  if (res.ok) {
                    setRejectOpen(false);
                    setRejectReason("");
                  }
                  return res;
                })
              }
            >
              Reject application
            </Button>
          </>
        }
      >
        <Field label="Reason" required>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Not enough availability this semester."
          />
        </Field>
      </Modal>
    </>
  );
}

/* ── Small pieces ──────────────────────────────────────────── */

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
        {Icon && <Icon className="size-3.5" />}
        {title}
      </h3>
      {children}
    </div>
  );
}

function InfoGrid({
  rows,
}: {
  rows: { label: string; value: string; icon?: React.ElementType }[];
}) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {rows.map((r) => (
        <div key={r.label} className="min-w-0">
          <dt className="text-[11px] text-[var(--text-muted)]">{r.label}</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-medium">
            {r.icon && <r.icon className="size-3.5 shrink-0 text-[var(--text-muted)]" />}
            <span className="truncate">{r.value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
