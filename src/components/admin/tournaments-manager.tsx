"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCheck,
  ExternalLink,
  Pencil,
  Plus,
  Settings2,
  Shuffle,
  Trash2,
  Trophy,
  Undo2,
  Users,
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
  Tabs,
  Textarea,
} from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { DangerNote } from "@/components/admin/shell";
import {
  deleteTeam,
  deleteTournament,
  generateDraw,
  getTournamentAdminData,
  saveMatchResult,
  saveTeam,
  saveTournament,
  setChampion,
  setTeamApproval,
  type TournamentInput,
} from "@/app/actions/tournaments";
import { SPORTS, TIEBREAKERS, TOURNAMENT_FORMATS, MATCH_STATUSES } from "@/lib/constants";
import { cn, formatDate } from "@/lib/utils";
import type { TournamentVM } from "@/lib/types";

const EMPTY: TournamentInput = {
  name: "",
  sport: "Football",
  description: "",
  format: "league",
  teamSize: 5,
  maxTeams: 8,
  pointsWin: 3,
  pointsDraw: 1,
  pointsLoss: 0,
  tiebreakers: ["goal_difference", "goals_for"],
  groupCount: 2,
  advancePerGroup: 2,
  matchDuration: 60,
  venues: [],
  rules: "",
  seeding: "random",
  published: false,
  status: "setup",
};

const STATUS_COLOR: Record<string, string> = {
  setup: "#6B7490",
  registration: "#FED501",
  running: "#4C9F70",
  finished: "#7C5CD6",
};

export function TournamentsManager({ tournaments }: { tournaments: TournamentVM[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [editor, setEditor] = React.useState<{ open: boolean; id?: string }>({ open: false });
  const [form, setForm] = React.useState<TournamentInput>(EMPTY);
  const [venuesText, setVenuesText] = React.useState("");
  const [deleting, setDeleting] = React.useState<TournamentVM | null>(null);
  const [managing, setManaging] = React.useState<TournamentVM | null>(null);

  function openNew() {
    setForm(EMPTY);
    setVenuesText("");
    setEditor({ open: true });
  }

  function openEdit(t: TournamentVM) {
    setForm({
      name: t.name,
      sport: t.sport,
      description: t.description ?? "",
      format: t.format,
      teamSize: t.teamSize,
      maxTeams: t.maxTeams,
      startsAt: t.startsAt ? new Date(t.startsAt).toISOString().slice(0, 16) : "",
      pointsWin: t.pointsWin ?? 3,
      pointsDraw: t.pointsDraw ?? 1,
      pointsLoss: t.pointsLoss ?? 0,
      tiebreakers: t.tiebreakers ?? ["goal_difference", "goals_for"],
      rules: t.rules ?? "",
      venues: t.venues ?? [],
      published: t.published,
      status: t.status,
    });
    setVenuesText((t.venues ?? []).join(", "));
    setEditor({ open: true, id: t._id });
  }

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        setEditor({ open: false });
        setDeleting(null);
        router.refresh();
      } else toast(res.error ?? "Something went wrong.", "error");
    });

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button variant="spark" icon={<Plus className="size-4" />} onClick={openNew}>
          New tournament
        </Button>
      </div>

      {!tournaments.length ? (
        <EmptyState
          icon={<Trophy className="size-6" />}
          title="No tournaments yet" description="Create one, add teams, then generate the draw." action={
            <Button variant="spark" icon={<Plus className="size-4" />} onClick={openNew}>
              New tournament
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => (
            <Card key={t._id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Chip color={STATUS_COLOR[t.status]} dot>
                  {t.status}
                </Chip>
                <div className="flex gap-1">
                  <Link href={`/league/${t.slug}`} target="_blank" title="View public page">
                    <button className="p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]">
                      <ExternalLink className="size-3.5" />
                    </button>
                  </Link>
                  <button
                    onClick={() => openEdit(t)}
                    title="Edit" className="p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleting(t)}
                    title="Delete" className="p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="mt-3 font-display text-lg">{t.name}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">
                {t.description || "No description."}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                <Chip>{t.sport}</Chip>
                <Chip>{TOURNAMENT_FORMATS.find((f) => f.key === t.format)?.label}</Chip>
                <Chip>
                  <Users className="size-3" />
                  {t.maxTeams}
                </Chip>
                {!t.published && <Chip color="#E07B39">Unpublished</Chip>}
              </div>

              <Button
                variant="outline" className="mt-4 w-full" icon={<Settings2 className="size-4" />}
                onClick={() => setManaging(t)}
              >
                Teams & fixtures
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Editor */}
      <Modal
        open={editor.open}
        onClose={() => setEditor({ open: false })}
        title={editor.id ? "Edit tournament" : "New tournament"}
        description="Everything here is editable — format, points, tiebreakers, squad size." size="lg" footer={
          <>
            <Button variant="ghost" onClick={() => setEditor({ open: false })}>
              Cancel
            </Button>
            <Button
              variant="spark" loading={pending}
              disabled={!form.name.trim()}
              onClick={() =>
                run(() =>
                  saveTournament({
                    ...form,
                    id: editor.id,
                    venues: venuesText
                      .split(",")
                      .map((v) => v.trim())
                      .filter(Boolean),
                  }),
                )
              }
            >
              {editor.id ? "Save" : "Create"}
            </Button>
          </>
        }
      >
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Name" required className="sm:col-span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="The Comeback Athlete Academy"
            />
          </Field>

          <Field label="Sport" required>
            <Select value={form.sport} onChange={(e) => setForm({ ...form, sport: e.target.value })}>
              {SPORTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Format" required>
            <Select
              value={form.format}
              onChange={(e) => setForm({ ...form, format: e.target.value })}
            >
              {TOURNAMENT_FORMATS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Squad size">
            <Input
              type="number" min={1}
              value={form.teamSize}
              onChange={(e) => setForm({ ...form, teamSize: Number(e.target.value) })}
            />
          </Field>
          <Field label="Max teams">
            <Input
              type="number" min={2}
              value={form.maxTeams}
              onChange={(e) => setForm({ ...form, maxTeams: Number(e.target.value) })}
            />
          </Field>

          <Field label="Starts">
            <Input
              type="datetime-local" value={form.startsAt ?? ""}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
          </Field>
          <Field label="Seeding" required>
            <Select
              value={form.seeding}
              onChange={(e) => setForm({ ...form, seeding: e.target.value })}
            >
              <option value="random">Random draw</option>
              <option value="manual">By seed number</option>
              <option value="xp">By squad XP</option>
            </Select>
          </Field>

          <Field label="Description" className="sm:col-span-2">
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>

          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium">Points</p>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ["pointsWin", "Win"],
                  ["pointsDraw", "Draw"],
                  ["pointsLoss", "Loss"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} label={label} optional={false}>
                  <Input
                    type="number" value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
                    className="text-center"
                  />
                </Field>
              ))}
            </div>
          </div>

          <Field
            label="Tiebreaker order" className="sm:col-span-2" hint="Applied top to bottom when points are level."
          >
            <div className="flex flex-wrap gap-2">
              {TIEBREAKERS.map((t) => {
                const idx = form.tiebreakers.indexOf(t.key);
                const on = idx >= 0;
                return (
                  <button
                    key={t.key}
                    type="button" onClick={() =>
                      setForm({
                        ...form,
                        tiebreakers: on
                          ? form.tiebreakers.filter((x) => x !== t.key)
                          : [...form.tiebreakers, t.key],
                      })
                    }
                    className={cn(
                      "ax-label flex items-center gap-1.5 border-2 px-3 py-2 text-[11px] transition-all active:translate-y-0.5",
                      on
                        ? "border-ax-blue bg-ax-blue text-white"
                        : "border-[var(--border)] hover:border-ax-blue-300",
                    )}
                  >
                    {on && (
                      <span className="ax-figure flex size-4 items-center justify-center bg-white/25 text-[10px]">
                        {idx + 1}
                      </span>
                    )}
                    {t.label}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="Venues" className="sm:col-span-2" hint="Comma separated.">
            <Input
              value={venuesText}
              onChange={(e) => setVenuesText(e.target.value)}
              placeholder="MIU Main Field, MIU Indoor Court"
            />
          </Field>

          <Field label="Rules" className="sm:col-span-2">
            <Textarea
              value={form.rules}
              onChange={(e) => setForm({ ...form, rules: e.target.value })}
              placeholder="Match length, substitutions, discipline…"
            />
          </Field>

          <div className="sm:col-span-2">
            <Checkbox
              checked={form.published ?? false}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              label="Published — visible on the public league page"
            />
          </div>
        </div>
      </Modal>

      {managing && (
        <TournamentWorkspace tournament={managing} onClose={() => setManaging(null)} />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete "${deleting?.name}"?`}
        message="Teams, fixtures and results for this tournament are deleted too." confirmLabel="Delete" danger
        loading={pending}
        onConfirm={() => run(() => deleteTournament(deleting!._id))}
      />
    </>
  );
}

/* ── Workspace ─────────────────────────────────────────────── */

interface AdminTeam {
  _id: string;
  name: string;
  color?: string;
  seed?: number;
  group?: string;
  players?: string[];
  eliminated?: boolean;
  approved?: boolean;
}
interface AdminMatch {
  _id: string;
  round: number;
  roundLabel?: string;
  homeTeam?: { _id: string; name: string } | null;
  awayTeam?: { _id: string; name: string } | null;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  scheduledAt?: string | null;
  venue?: string;
  mvp?: { _id: string; name: string } | null;
}

function TournamentWorkspace({
  tournament,
  onClose,
}: {
  tournament: TournamentVM;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [tab, setTab] = React.useState("teams");
  const [data, setData] = React.useState<{
    teams: AdminTeam[];
    matches: AdminMatch[];
    members: { _id: string; name: string }[];
  } | null>(null);

  const [teamName, setTeamName] = React.useState("");
  const [editingMatch, setEditingMatch] = React.useState<AdminMatch | null>(null);
  const [result, setResult] = React.useState({
    homeScore: 0,
    awayScore: 0,
    status: "finished",
    venue: "",
    notes: "",
    mvpId: "",
  });
  const [confirmDraw, setConfirmDraw] = React.useState(false);
  const [fixtureFilter, setFixtureFilter] = React.useState<"all" | "todo" | "done">("all");
  const [fixtureQuery, setFixtureQuery] = React.useState("");

  const load = React.useCallback(async () => {
    const d = await getTournamentAdminData(tournament._id);
    if (d) setData({ teams: d.teams, matches: d.matches, members: d.members });
    else setData({ teams: [], matches: [], members: [] });
  }, [tournament._id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        await load();
        router.refresh();
      } else toast(res.error ?? "Something went wrong.", "error");
    });

  /* Only approved teams go into the draw, so that is the number the Teams tab
     has to answer for. A squad that registered but has not been accepted is
     not a squad you can draw against anyone. */
  const teams = data?.teams ?? [];
  const pendingTeams = teams.filter((t) => !t.approved);
  const approvedCount = teams.length - pendingTeams.length;

  /* The fixture list is the part of this screen that gets long: a ten-team
     league is forty-five rows, and the job is nearly always "put in the
     results from last night". So it is filtered and searched first, then cut
     into rounds, so what you came to do is a short list rather than a scroll. */
  const matches = data?.matches ?? [];
  const playedCount = matches.filter((m) => m.status === "finished").length;

  const visibleMatches = matches.filter((m) => {
    const finished = m.status === "finished";
    if (fixtureFilter === "todo" && finished) return false;
    if (fixtureFilter === "done" && !finished) return false;

    const q = fixtureQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.homeTeam?.name ?? "").toLowerCase().includes(q) ||
      (m.awayTeam?.name ?? "").toLowerCase().includes(q)
    );
  });

  // Rounds keep the order the draw put them in rather than being re-sorted.
  const rounds: { key: string; label: string; matches: AdminMatch[] }[] = [];
  for (const m of visibleMatches) {
    const label = m.roundLabel || `Round ${m.round}`;
    const last = rounds.find((r) => r.key === label);
    if (last) last.matches.push(m);
    else rounds.push({ key: label, label, matches: [m] });
  }

  function openResult(m: AdminMatch) {
    setEditingMatch(m);
    setResult({
      homeScore: m.homeScore ?? 0,
      awayScore: m.awayScore ?? 0,
      status: m.status === "scheduled" ? "finished" : m.status,
      venue: m.venue ?? "",
      notes: "",
      mvpId: m.mvp?._id ?? "",
    });
  }

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={tournament.name}
        description="Teams, the draw, and match results." size="xl"
      >
        <Tabs
          tabs={[
            { key: "teams", label: "Teams", count: data?.teams.length },
            { key: "fixtures", label: "Fixtures", count: data?.matches.length },
          ]}
          active={tab}
          onChange={setTab}
          className="mb-5"
        />

        {!data ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading…</p>
        ) : tab === "teams" ? (
          <>
            <div className="mb-4 flex gap-2">
              <Input
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team name" onKeyDown={(e) => {
                  if (e.key === "Enter" && teamName.trim()) {
                    e.preventDefault();
                    run(async () => {
                      const res = await saveTeam({
                        tournamentId: tournament._id,
                        name: teamName,
                        seed: (data?.teams.length ?? 0) + 1,
                      });
                      if (res.ok) setTeamName("");
                      return res;
                    });
                  }
                }}
              />
              <Button
                variant="spark" loading={pending}
                disabled={!teamName.trim()}
                icon={<Plus className="size-4" />}
                onClick={() =>
                  run(async () => {
                    const res = await saveTeam({
                      tournamentId: tournament._id,
                      name: teamName,
                      seed: (data?.teams.length ?? 0) + 1,
                    });
                    if (res.ok) setTeamName("");
                    return res;
                  })
                }
              >
                Add team
              </Button>
            </div>

            {teams.length ? (
              <>
                {/* Entries that have not been accepted yet are the one thing on
                    this tab that needs doing, so they say so and carry the
                    button that does it. */}
                {pendingTeams.length ? (
                  <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-2 border-ax-yellow/60 bg-ax-yellow/[0.08] p-3">
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="font-semibold">
                        {pendingTeams.length} {pendingTeams.length === 1 ? "entry" : "entries"}{" "}
                        waiting to be approved.
                      </span>{" "}
                      <span className="text-[var(--text-muted)]">
                        Only approved teams go into the draw.
                      </span>
                    </span>
                    <Button
                      variant="spark" loading={pending}
                      icon={<CheckCheck className="size-4" />}
                      onClick={() =>
                        run(() => setTeamApproval(pendingTeams.map((t) => t._id), true))
                      }
                    >
                      Approve all
                    </Button>
                  </div>
                ) : null}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {teams.map((t) => (
                    <div
                      key={t._id}
                      className={cn(
                        "flex items-center gap-3 border-2 p-3",
                        t.approved
                          ? "border-[var(--border)]"
                          : "border-ax-yellow/60 bg-ax-yellow/[0.06]",
                      )}
                    >
                      <span
                        className="size-3 shrink-0 rounded-full" style={{ background: t.color ?? "#203FD7" }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{t.name}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {!t.approved ? "Awaiting approval" : t.seed ? `Seed ${t.seed}` : "Approved"}
                          {t.eliminated ? " · eliminated" : ""}
                        </span>
                      </span>
                      {t.approved ? (
                        <button
                          onClick={() => run(() => setTeamApproval([t._id], false))}
                          aria-label={`Move ${t.name} back to pending`}
                          title="Move back to pending"
                          className="p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                        >
                          <Undo2 className="size-3.5" />
                        </button>
                      ) : (
                        <Button
                          size="sm" loading={pending}
                          icon={<Check className="size-3.5" />}
                          onClick={() => run(() => setTeamApproval([t._id], true))}
                        >
                          Approve
                        </Button>
                      )}
                      <button
                        onClick={() => run(() => deleteTeam(t._id))}
                        aria-label={`Remove ${t.name}`}
                        className="p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-6">
                  <DangerNote>
                    Generating the draw replaces every existing fixture and result for this
                    tournament.
                  </DangerNote>
                  {/* The button counts the teams the draw will actually use, so
                      it can no longer invite a click that the server refuses. */}
                  <Button
                    variant="spark" className="mt-3 w-full" disabled={approvedCount < 2}
                    icon={<Shuffle className="size-4" />}
                    onClick={() => setConfirmDraw(true)}
                  >
                    Generate {TOURNAMENT_FORMATS.find((f) => f.key === tournament.format)?.label}{" "}
                    fixtures
                    <span className="opacity-70">
                      {" "}· {approvedCount} {approvedCount === 1 ? "team" : "teams"}
                    </span>
                  </Button>
                  {approvedCount < 2 ? (
                    <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                      {approvedCount === 0 && pendingTeams.length
                        ? "Approve at least two teams first."
                        : "A draw needs at least two approved teams."}
                    </p>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                Add teams before generating the draw.
              </p>
            )}
          </>
        ) : (
          <div className="space-y-2.5">
            {matches.length ? (
              <>
                {/* How far through the tournament is, before anything else:
                    it is the first thing anyone opening this tab looks for. */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-2 border-[var(--border)] bg-[var(--bg-subtle)] p-3">
                  <span className="ax-figure text-lg leading-none">
                    {playedCount}
                    <span className="text-[var(--text-muted)]">/{matches.length}</span>
                  </span>
                  <span className="ax-label text-[9px] text-[var(--text-muted)]">results in</span>
                  <span
                    aria-hidden
                    className="h-2 min-w-20 flex-1 border-2 border-[var(--border)] bg-[var(--bg)]"
                  >
                    <span
                      className="block h-full bg-ax-yellow transition-[width] duration-300"
                      style={{
                        width: `${matches.length ? (playedCount / matches.length) * 100 : 0}%`,
                      }}
                    />
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ["todo", `To play · ${matches.length - playedCount}`],
                      ["done", `Played · ${playedCount}`],
                      ["all", `All · ${matches.length}`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFixtureFilter(key)}
                      className={cn(
                        "ax-label border-2 px-3 py-2 text-[9px] transition-colors",
                        fixtureFilter === key
                          ? "border-ax-blue bg-ax-blue text-white"
                          : "border-[var(--border)] text-[var(--text-muted)] hover:border-ax-blue-300",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                  <Input
                    value={fixtureQuery}
                    onChange={(e) => setFixtureQuery(e.target.value)}
                    placeholder="Find a team…"
                    className="min-w-40 flex-1"
                  />
                </div>

                {rounds.length ? (
                  rounds.map((r) => {
                    const done = r.matches.filter((m) => m.status === "finished").length;
                    return (
                      <div key={r.key} className="pt-2.5">
                        <div className="mb-2 flex items-baseline gap-2.5 border-b-2 border-[var(--border)] pb-1.5">
                          <span className="ax-label text-[10px]">{r.label}</span>
                          <span aria-hidden className="h-px flex-1 bg-[var(--border-soft)]" />
                          <span className="ax-label text-[9px] text-[var(--text-muted)]">
                            {done}/{r.matches.length} in
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          {r.matches.map((m) => (
                            <button
                              key={m._id}
                              onClick={() => openResult(m)}
                              className={cn(
                                "flex w-full items-center gap-3 border-2 p-3 text-left transition-colors",
                                m.status === "finished"
                                  ? "border-[var(--border)] hover:bg-[var(--bg-subtle)]"
                                  : "border-ax-yellow/60 bg-ax-yellow/[0.06] hover:bg-ax-yellow/15",
                              )}
                            >
                              <span className="flex-1 truncate text-right text-sm font-medium">
                                {m.homeTeam?.name ?? "TBD"}
                              </span>
                              <span
                                className={cn(
                                  "shrink-0 px-2.5 py-1 ax-figure text-sm",
                                  m.status === "finished"
                                    ? "bg-ax-blue text-white"
                                    : "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
                                )}
                              >
                                {m.status === "finished"
                                  ? `${m.homeScore} – ${m.awayScore}`
                                  : "vs"}
                              </span>
                              <span className="flex-1 truncate text-sm font-medium">
                                {m.awayTeam?.name ?? "TBD"}
                              </span>
                              <span className="w-28 shrink-0 text-right text-[11px] text-[var(--text-muted)]">
                                {m.status === "finished" ? (
                                  m.scheduledAt ? (
                                    formatDate(m.scheduledAt)
                                  ) : (
                                    "—"
                                  )
                                ) : (
                                  <span className="ax-label text-[9px] text-ax-ink dark:text-ax-yellow">
                                    Enter result
                                  </span>
                                )}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                    {fixtureFilter === "todo"
                      ? "Every fixture has a result. Nothing left to enter."
                      : "No fixture matches that search."}
                  </p>
                )}
              </>
            ) : (
              <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                No fixtures yet. Generate the draw from the Teams tab.
              </p>
            )}

            {Boolean(data.teams.length) && tournament.status !== "finished" && (
              <div className="mt-6 border-t-2 border-[var(--border)] pt-5">
                <p className="mb-2.5 text-sm font-medium">Crown the champion</p>
                <div className="flex gap-2">
                  <Select
                    onChange={(e) =>
                      e.target.value && run(() => setChampion(tournament._id, e.target.value))
                    }
                    defaultValue=""
                  >
                    <option value="">Pick the winning team…</option>
                    {data.teams.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Every player on that team gets the Event Champion badge.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Result entry */}
      <Modal
        open={Boolean(editingMatch)}
        onClose={() => setEditingMatch(null)}
        title="Match result" description={`${editingMatch?.homeTeam?.name ?? "TBD"} vs ${editingMatch?.awayTeam?.name ?? "TBD"}`}
        size="sm" footer={
          <>
            <Button variant="ghost" onClick={() => setEditingMatch(null)}>
              Cancel
            </Button>
            <Button
              variant="spark" loading={pending}
              onClick={() =>
                run(async () => {
                  const res = await saveMatchResult({
                    matchId: editingMatch!._id,
                    homeScore: result.status === "finished" ? result.homeScore : null,
                    awayScore: result.status === "finished" ? result.awayScore : null,
                    status: result.status,
                    venue: result.venue,
                    notes: result.notes,
                    mvpId: result.mvpId || null,
                  });
                  if (res.ok) setEditingMatch(null);
                  return res;
                })
              }
            >
              Save result
            </Button>
          </>
        }
      >
        <div className="mb-4 flex items-center justify-center gap-4">
          <div className="text-center">
            <p className="mb-2 max-w-28 truncate text-sm font-semibold">
              {editingMatch?.homeTeam?.name ?? "TBD"}
            </p>
            <Input
              type="number" min={0}
              value={result.homeScore}
              onChange={(e) => setResult({ ...result, homeScore: Number(e.target.value) })}
              className="w-20 text-center font-display text-xl"
            />
          </div>
          <span className="pt-7 text-xl text-[var(--text-muted)]">–</span>
          <div className="text-center">
            <p className="mb-2 max-w-28 truncate text-sm font-semibold">
              {editingMatch?.awayTeam?.name ?? "TBD"}
            </p>
            <Input
              type="number" min={0}
              value={result.awayScore}
              onChange={(e) => setResult({ ...result, awayScore: Number(e.target.value) })}
              className="w-20 text-center font-display text-xl"
            />
          </div>
        </div>

        <Field label="Status" required>
          <Select
            value={result.status}
            onChange={(e) => setResult({ ...result, status: e.target.value })}
          >
            {MATCH_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Venue">
          <Input
            value={result.venue}
            onChange={(e) => setResult({ ...result, venue: e.target.value })}
          />
        </Field>

        <Field label="MVP" hint="Awards 20 XP to the player.">
          <Select
            value={result.mvpId}
            onChange={(e) => setResult({ ...result, mvpId: e.target.value })}
          >
            <option value="">No MVP</option>
            {data?.members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Notes">
          <Textarea
            value={result.notes}
            onChange={(e) => setResult({ ...result, notes: e.target.value })}
          />
        </Field>

        <p className="bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
          Saving a finished result awards 150 XP to every player in the winning squad and advances
          the bracket automatically.
        </p>
      </Modal>

      <ConfirmDialog
        open={confirmDraw}
        onClose={() => setConfirmDraw(false)}
        title="Generate the draw?" message="Every existing fixture and result for this tournament is replaced." confirmLabel="Generate" danger
        loading={pending}
        onConfirm={() =>
          run(async () => {
            const res = await generateDraw(tournament._id);
            if (res.ok) {
              setConfirmDraw(false);
              setTab("fixtures");
            }
            return res;
          })
        }
      />
    </>
  );
}
