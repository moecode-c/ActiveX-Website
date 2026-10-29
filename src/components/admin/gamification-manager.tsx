"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as Icons from "lucide-react";
import { RotateCcw, Save, Sparkles, Trophy, Zap } from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  Chip,
  Field,
  Input,
  Select,
  Tabs,
} from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { DangerNote } from "@/components/admin/shell";
import { LevelRing } from "@/components/brand";
import { saveXpRules } from "@/app/actions/content";
import { createSeason, toggleBadge } from "@/app/actions/members";
import {
  DEFAULT_LEVELS,
  DEFAULT_XP_RULES,
  RARITY_COLOR,
  XP_RULE_KEYS,
  XP_RULE_LABEL,
  type LevelDef,
  type Rarity,
  type XpRuleKey,
} from "@/lib/constants";
import { cn, compactNumber } from "@/lib/utils";
import type { BadgeVM } from "@/lib/types";
import type { MemberRowVM } from "@/lib/admin-queries";

function LucideIcon({ name, className }: { name: string; className?: string }) {
  const Cmp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  const Final = Cmp ?? Icons.Award;
  return <Final className={className} />;
}

export function GamificationManager({
  xpRules,
  levels,
  badges,
  members,
  canEditRules,
  canManageSeasons,
  activeSeason,
}: {
  xpRules: Record<string, number>;
  levels: LevelDef[];
  badges: BadgeVM[];
  members: MemberRowVM[];
  canEditRules: boolean;
  canManageSeasons: boolean;
  activeSeason: { name: string; startsAt: string } | null;
}) {
  const [tab, setTab] = React.useState("rules");

  return (
    <>
      <Tabs
        tabs={[
          { key: "rules", label: "XP rules" },
          { key: "levels", label: "Levels", count: levels.length },
          { key: "badges", label: "Badges", count: badges.length },
          ...(canManageSeasons ? [{ key: "seasons", label: "Seasons" }] : []),
        ]}
        active={tab}
        onChange={setTab}
        className="mb-6"
      />

      {tab === "rules" && (
        <RulesEditor xpRules={xpRules} levels={levels} canEdit={canEditRules} />
      )}
      {tab === "levels" && (
        <LevelsEditor xpRules={xpRules} levels={levels} canEdit={canEditRules} />
      )}
      {tab === "badges" && <BadgesPanel badges={badges} members={members} />}
      {tab === "seasons" && <SeasonsPanel activeSeason={activeSeason} />}
    </>
  );
}

/* ── XP rules ──────────────────────────────────────────────── */

function RulesEditor({
  xpRules,
  levels,
  canEdit,
}: {
  xpRules: Record<string, number>;
  levels: LevelDef[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [rules, setRules] = React.useState<Record<string, number>>({
    ...DEFAULT_XP_RULES,
    ...xpRules,
  });

  const dirty = XP_RULE_KEYS.some((k) => rules[k] !== (xpRules[k] ?? DEFAULT_XP_RULES[k]));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Card className="p-5">
        <h2 className="font-display font-bold">What earns XP</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          These values apply to new awards. Everything already in the ledger keeps the amount it
          was given.
        </p>

        <div className="mt-5 space-y-3">
          {XP_RULE_KEYS.map((key) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 rounded-xl bg-[var(--bg-subtle)] p-3"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <Zap className="size-4 text-ax-yellow-600" />
                {XP_RULE_LABEL[key as XpRuleKey]}
              </span>
              <Input
                type="number"
                value={rules[key] ?? 0}
                disabled={!canEdit}
                onChange={(e) => setRules({ ...rules, [key]: Number(e.target.value) })}
                className="w-24 text-center"
              />
            </div>
          ))}
        </div>

        {canEdit ? (
          <div className="mt-5 flex gap-2">
            <Button
              variant="spark"
              className="flex-1"
              loading={pending}
              disabled={!dirty}
              icon={<Save className="size-4" />}
              onClick={() =>
                startTransition(async () => {
                  const res = await saveXpRules(rules, levels);
                  if (res.ok) {
                    toast(res.message ?? "Saved.", "success");
                    router.refresh();
                  } else toast(res.error, "error");
                })
              }
            >
              Save rules
            </Button>
            <Button
              variant="ghost"
              icon={<RotateCcw className="size-4" />}
              onClick={() => setRules({ ...DEFAULT_XP_RULES })}
            >
              Reset
            </Button>
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
            Only the President can change XP rules.
          </p>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-display font-bold">How it adds up</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          A member doing one session a week for a full semester.
        </p>

        <div className="mt-5 space-y-3">
          {[
            { label: "14 weekly sessions", xp: (rules.attend_session ?? 0) * 14 },
            { label: "14 streak weeks", xp: (rules.streak_week ?? 0) * 14 },
            { label: "3 events", xp: (rules.attend_event ?? 0) * 3 },
            { label: "8 volunteer hours", xp: (rules.volunteer_hour ?? 0) * 8 },
            { label: "2 trivia nights", xp: (rules.trivia_participate ?? 0) * 2 },
          ].map((r) => (
            <div key={r.label} className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-muted)]">{r.label}</span>
              <span className="font-display font-bold tabular-nums">
                +{r.xp.toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-4">
          <span className="font-medium">Semester total</span>
          <span className="font-display text-xl font-extrabold tabular-nums">
            {(
              (rules.attend_session ?? 0) * 14 +
              (rules.streak_week ?? 0) * 14 +
              (rules.attend_event ?? 0) * 3 +
              (rules.volunteer_hour ?? 0) * 8 +
              (rules.trivia_participate ?? 0) * 2
            ).toLocaleString()}{" "}
            XP
          </span>
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          Compare that against your level thresholds — a committed member should reach roughly
          Regular or Veteran in one semester.
        </p>
      </Card>
    </div>
  );
}

/* ── Levels ────────────────────────────────────────────────── */

function LevelsEditor({
  xpRules,
  levels,
  canEdit,
}: {
  xpRules: Record<string, number>;
  levels: LevelDef[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [rows, setRows] = React.useState<LevelDef[]>(levels.length ? levels : DEFAULT_LEVELS);

  function update(i: number, patch: Partial<LevelDef>) {
    setRows(rows.map((r, j) => (i === j ? { ...r, ...patch } : r)));
  }

  return (
    <Card className="p-5">
      <h2 className="font-display font-bold">Levels</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Lifetime XP decides a member&apos;s level. Crossing a threshold triggers the level-up
        takeover on their dashboard.
      </p>

      <div className="mt-6 space-y-3">
        {rows.map((lvl, i) => (
          <div
            key={lvl.key}
            className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--bg-subtle)] p-3"
          >
            <LevelRing progress={100} size={44} stroke={4} color={lvl.color}>
              <span className="font-display text-xs font-extrabold">{i + 1}</span>
            </LevelRing>
            <Input
              value={lvl.name}
              disabled={!canEdit}
              onChange={(e) => update(i, { name: e.target.value })}
              className="w-32"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted)]">from</span>
              <Input
                type="number"
                value={lvl.minXp}
                disabled={!canEdit}
                onChange={(e) => update(i, { minXp: Number(e.target.value) })}
                className="w-28 text-center"
              />
              <span className="text-xs text-[var(--text-muted)]">XP</span>
            </div>
            <input
              type="color"
              value={lvl.color}
              disabled={!canEdit}
              onChange={(e) => update(i, { color: e.target.value })}
              className="size-9 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-transparent"
            />
            <span className="ml-auto text-xs text-[var(--text-muted)]">
              {i < rows.length - 1
                ? `${compactNumber(rows[i + 1].minXp - lvl.minXp)} XP span`
                : "Top level"}
            </span>
          </div>
        ))}
      </div>

      {canEdit && (
        <Button
          variant="spark"
          className="mt-5"
          loading={pending}
          icon={<Save className="size-4" />}
          onClick={() =>
            startTransition(async () => {
              const res = await saveXpRules({ ...DEFAULT_XP_RULES, ...xpRules }, rows);
              if (res.ok) {
                toast(res.message ?? "Saved.", "success");
                router.refresh();
              } else toast(res.error, "error");
            })
          }
        >
          Save levels
        </Button>
      )}
    </Card>
  );
}

/* ── Badges ────────────────────────────────────────────────── */

function BadgesPanel({ badges, members }: { badges: BadgeVM[]; members: MemberRowVM[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [awarding, setAwarding] = React.useState<BadgeVM | null>(null);
  const [memberId, setMemberId] = React.useState("");

  return (
    <>
      <DangerNote>
        Badge definitions are fixed and shipped with the platform — you can award or revoke them,
        but not create or edit them.
      </DangerNote>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {badges.map((b) => {
          const color = RARITY_COLOR[b.rarity as Rarity] ?? "#9AA3B8";
          return (
            <Card key={b.slug} className="relative overflow-hidden p-4">
              {b.rarity === "legendary" && (
                <span className="ax-holo pointer-events-none absolute inset-0 opacity-[0.1]" />
              )}
              <div className="relative flex items-start gap-3">
                <span
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: `color-mix(in srgb, ${color} 16%, transparent)`,
                    color,
                  }}
                >
                  <LucideIcon name={b.icon} className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold">{b.name}</p>
                  <Chip color={color} className="mt-1 capitalize">
                    {b.rarity}
                  </Chip>
                </div>
              </div>

              <p className="relative mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                {b.description}
              </p>

              <div className="relative mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {b.condition
                    ? `Auto at ${b.condition.metric.replace(/_/g, " ")} ≥ ${b.condition.gte}`
                    : "Manual award only"}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAwarding(b);
                    setMemberId("");
                  }}
                >
                  Award
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(awarding)}
        onClose={() => setAwarding(null)}
        title={`Award ${awarding?.name}`}
        description="Manually grant this badge to a member."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAwarding(null)}>
              Cancel
            </Button>
            <Button
              variant="spark"
              loading={pending}
              disabled={!memberId}
              onClick={() =>
                startTransition(async () => {
                  const res = await toggleBadge(memberId, awarding!.slug, true);
                  if (res.ok) {
                    toast(res.message ?? "Awarded.", "success");
                    setAwarding(null);
                    router.refresh();
                  } else toast(res.error, "error");
                })
              }
            >
              Award badge
            </Button>
          </>
        }
      >
        <Field label="Member" required>
          <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">Pick a member…</option>
            {members
              .filter((m) => m.status === "active")
              .map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
          </Select>
        </Field>
      </Modal>
    </>
  );
}

/* ── Seasons ───────────────────────────────────────────────── */

function SeasonsPanel({
  activeSeason,
}: {
  activeSeason: { name: string; startsAt: string } | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [name, setName] = React.useState("");
  const [confirm, setConfirm] = React.useState(false);

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display font-bold">Current season</h2>
          {activeSeason ? (
            <div className="mt-4 rounded-xl bg-[var(--bg-subtle)] p-4">
              <p className="font-display text-xl font-extrabold">{activeSeason.name}</p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Running since {new Date(activeSeason.startsAt).toLocaleDateString("en-GB")}
              </p>
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-[var(--bg-subtle)] p-4 text-sm text-[var(--text-muted)]">
              No season is running. Seasonal XP is still being tracked — start one to group it
              properly.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display font-bold">Start a new season</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Each semester is a season. Starting one archives the current board to the Hall of Fame
            and resets everyone&apos;s seasonal XP to zero.
          </p>

          <DangerNote>
            <strong>Lifetime XP, levels and badges are never reset.</strong> Only the seasonal
            leaderboard starts fresh.
          </DangerNote>

          <Field label="Season name" required className="mt-4">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Spring 2026"
            />
          </Field>

          <Button
            variant="spark"
            className="w-full"
            disabled={!name.trim()}
            icon={<Trophy className="size-4" />}
            onClick={() => setConfirm(true)}
          >
            Start season
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Start "${name}"?`}
        message="Every member's seasonal XP resets to zero and the current leaderboard is archived. Lifetime XP, levels and badges are kept. This cannot be undone."
        confirmLabel="Start season"
        danger
        loading={pending}
        onConfirm={() =>
          startTransition(async () => {
            const res = await createSeason(name);
            if (res.ok) {
              toast(res.message ?? "Season started.", "success");
              setConfirm(false);
              setName("");
              router.refresh();
            } else toast(res.error, "error");
          })
        }
      />
    </>
  );
}
