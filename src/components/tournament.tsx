"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CalendarDays, MapPin, Star, Trophy } from "lucide-react";
import { Card, Chip, EmptyState, TableWrap, Tabs, Td, Th } from "@/components/ui";
import { cn, formatDate, formatTime } from "@/lib/utils";
import type { MatchVM, ScorerVM, StandingVM, TeamVM, TournamentVM } from "@/lib/types";

function teamName(t: MatchVM["homeTeam"], teams: TeamVM[]) {
  if (!t) return null;
  if (typeof t === "string") return teams.find((x) => x._id === t)?.name ?? null;
  return t.name;
}

/* ── Standings ─────────────────────────────────────────────── */

export function StandingsTable({
  standings,
  advancing = 0,
}: {
  standings: StandingVM[];
  advancing?: number;
}) {
  if (!standings.length) {
    return (
      <EmptyState
        icon={<Trophy className="size-6" />}
        title="No results yet"
        description="The table fills in automatically as match results are entered."
      />
    );
  }

  return (
    <TableWrap>
      <table className="w-full">
        <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <tr>
            <Th className="w-12">#</Th>
            <Th>Team</Th>
            <Th className="text-center">P</Th>
            <Th className="hidden text-center sm:table-cell">W</Th>
            <Th className="hidden text-center sm:table-cell">D</Th>
            <Th className="hidden text-center sm:table-cell">L</Th>
            <Th className="hidden text-center md:table-cell">GF</Th>
            <Th className="hidden text-center md:table-cell">GA</Th>
            <Th className="text-center">GD</Th>
            <Th className="text-center">Pts</Th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row, i) => (
            <motion.tr
              key={row.team}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.4), duration: 0.3 }}
              className={cn(
                "border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--bg-subtle)]",
                advancing > 0 && row.position <= advancing && "bg-emerald-50/50 dark:bg-emerald-950/20",
              )}
            >
              <Td>
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-md text-xs font-bold tabular-nums",
                    row.position === 1
                      ? "bg-ax-yellow text-ax-ink"
                      : "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
                  )}
                >
                  {row.position}
                </span>
              </Td>
              <Td className="font-semibold">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: row.color ?? "#203FD7" }}
                  />
                  <span className="truncate">{row.team}</span>
                </span>
              </Td>
              <Td className="text-center tabular-nums">{row.played}</Td>
              <Td className="hidden text-center tabular-nums sm:table-cell">{row.won}</Td>
              <Td className="hidden text-center tabular-nums sm:table-cell">{row.drawn}</Td>
              <Td className="hidden text-center tabular-nums sm:table-cell">{row.lost}</Td>
              <Td className="hidden text-center tabular-nums md:table-cell">{row.goalsFor}</Td>
              <Td className="hidden text-center tabular-nums md:table-cell">{row.goalsAgainst}</Td>
              <Td
                className={cn(
                  "text-center tabular-nums",
                  row.goalDifference > 0 && "text-emerald-600",
                  row.goalDifference < 0 && "text-rose-500",
                )}
              >
                {row.goalDifference > 0 ? "+" : ""}
                {row.goalDifference}
              </Td>
              <Td className="text-center font-display font-bold tabular-nums">{row.points}</Td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}

/* ── Match row ─────────────────────────────────────────────── */

export function MatchRow({ match, teams }: { match: MatchVM; teams: TeamVM[] }) {
  const home = teamName(match.homeTeam, teams);
  const away = teamName(match.awayTeam, teams);
  const finished = match.status === "finished";
  const mvpName = typeof match.mvp === "string" ? null : match.mvp?.name;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>{match.roundLabel || `Round ${match.round}`}</span>
        <Chip
          color={
            finished ? "#4C9F70" : match.status === "postponed" ? "#E07B39" : "#203FD7"
          }
          dot
        >
          {finished ? "Full time" : match.status === "postponed" ? "Postponed" : "Scheduled"}
        </Chip>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <span className="flex-1 truncate text-right text-sm font-semibold">
          {home ?? "TBD"}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-lg px-3 py-1.5 font-display text-base font-bold tabular-nums",
            finished ? "bg-ax-blue text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
          )}
        >
          {finished ? `${match.homeScore} – ${match.awayScore}` : "vs"}
        </span>
        <span className="flex-1 truncate text-sm font-semibold">{away ?? "TBD"}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
        {match.scheduledAt && (
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" />
            {formatDate(match.scheduledAt)} · {formatTime(match.scheduledAt)}
          </span>
        )}
        {match.venue && (
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5" />
            {match.venue}
          </span>
        )}
        {mvpName && (
          <span className="flex items-center gap-1.5 text-ax-yellow-600">
            <Star className="size-3.5 fill-current" />
            MVP {mvpName}
          </span>
        )}
      </div>
    </Card>
  );
}

/* ── Knockout bracket ──────────────────────────────────────── */

export function Bracket({ matches, teams }: { matches: MatchVM[]; teams: TeamVM[] }) {
  const rounds = React.useMemo(() => {
    const map = new Map<number, MatchVM[]>();
    for (const m of matches) {
      const list = map.get(m.round) ?? [];
      list.push(m);
      map.set(m.round, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [matches]);

  if (!rounds.length) {
    return (
      <EmptyState
        icon={<Trophy className="size-6" />}
        title="Bracket not drawn yet"
        description="Once registration closes and the draw is generated, it shows up here."
      />
    );
  }

  const roundLabel = (round: number, total: number) => {
    const fromEnd = total - round;
    if (fromEnd === 0) return "Final";
    if (fromEnd === 1) return "Semi-finals";
    if (fromEnd === 2) return "Quarter-finals";
    return `Round ${round}`;
  };

  return (
    <div className="no-scrollbar overflow-x-auto pb-4">
      <div className="flex min-w-max gap-6">
        {rounds.map(([round, list], ri) => (
          <div key={round} className="flex min-w-56 flex-col justify-around gap-4">
            <p className="text-center text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {roundLabel(round, rounds.length)}
            </p>
            {list.map((m, mi) => {
              const home = teamName(m.homeTeam, teams);
              const away = teamName(m.awayTeam, teams);
              const finished = m.status === "finished";
              const homeWon = finished && (m.homeScore ?? 0) > (m.awayScore ?? 0);
              const awayWon = finished && (m.awayScore ?? 0) > (m.homeScore ?? 0);

              return (
                <motion.div
                  key={m._id}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: ri * 0.14 + mi * 0.05,
                    duration: 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative"
                >
                  <Card className="overflow-hidden">
                    {[
                      { name: home, score: m.homeScore, won: homeWon },
                      { name: away, score: m.awayScore, won: awayWon },
                    ].map((side, i) => (
                      <div
                        key={i}
                        className={cn(
                          "flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm",
                          i === 0 && "border-b border-[var(--border)]",
                          side.won && "bg-ax-yellow-50 font-bold dark:bg-ax-ink-700",
                          finished && !side.won && "text-[var(--text-muted)]",
                        )}
                      >
                        <span className="truncate">{side.name ?? "TBD"}</span>
                        <span className="shrink-0 font-display tabular-nums">
                          {side.score ?? "–"}
                        </span>
                      </div>
                    ))}
                  </Card>

                  {ri < rounds.length - 1 && (
                    <motion.span
                      className="absolute left-full top-1/2 h-px bg-[var(--border-strong)]"
                      initial={{ width: 0 }}
                      animate={{ width: 24 }}
                      transition={{ delay: ri * 0.14 + mi * 0.05 + 0.3, duration: 0.3 }}
                    />
                  )}
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Top scorers ───────────────────────────────────────────── */

export function TopScorers({ scorers }: { scorers: ScorerVM[] }) {
  if (!scorers.length) {
    return (
      <Card className="p-6 text-center text-sm text-[var(--text-muted)]">
        Goals and assists appear here once match events are recorded.
      </Card>
    );
  }
  return (
    <Card className="divide-y divide-[var(--border)]">
      {scorers.map((s, i) => (
        <div key={`${s.name}-${i}`} className="flex items-center gap-3 p-3.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] font-display text-xs font-bold">
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{s.name}</span>
            <span className="text-[11px] text-[var(--text-muted)]">{s.team}</span>
          </span>
          <span className="text-right">
            <span className="block font-display text-sm font-bold tabular-nums">{s.goals}</span>
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              goals
            </span>
          </span>
          <span className="w-10 text-right">
            <span className="block font-display text-sm font-bold tabular-nums">{s.assists}</span>
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              ast
            </span>
          </span>
        </div>
      ))}
    </Card>
  );
}

/* ── Full tournament view ──────────────────────────────────── */

export function TournamentView({
  tournament,
  teams,
  matches,
  standings,
  topScorers,
}: {
  tournament: TournamentVM;
  teams: TeamVM[];
  matches: MatchVM[];
  standings: StandingVM[];
  topScorers: ScorerVM[];
}) {
  const isKnockout = tournament.format === "knockout" || tournament.format === "double_elim";
  const [tab, setTab] = React.useState(isKnockout ? "bracket" : "standings");

  const upcoming = matches.filter((m) => m.status !== "finished");
  const results = matches.filter((m) => m.status === "finished");

  const tabs = [
    ...(isKnockout
      ? [{ key: "bracket", label: "Bracket" }]
      : [{ key: "standings", label: "Standings" }]),
    { key: "fixtures", label: "Fixtures", count: upcoming.length },
    { key: "results", label: "Results", count: results.length },
    { key: "scorers", label: "Top scorers" },
    { key: "teams", label: "Teams", count: teams.length },
  ];

  return (
    <div className="space-y-6">
      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "standings" && (
        <StandingsTable standings={standings} advancing={tournament.format === "groups_knockout" ? 2 : 0} />
      )}
      {tab === "bracket" && <Bracket matches={matches} teams={teams} />}

      {tab === "fixtures" &&
        (upcoming.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {upcoming.map((m) => (
              <MatchRow key={m._id} match={m} teams={teams} />
            ))}
          </div>
        ) : (
          <EmptyState title="No fixtures scheduled" description="Check back once the next round is drawn." />
        ))}

      {tab === "results" &&
        (results.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((m) => (
              <MatchRow key={m._id} match={m} teams={teams} />
            ))}
          </div>
        ) : (
          <EmptyState title="No results yet" description="Scores show up as soon as they're entered." />
        ))}

      {tab === "scorers" && <TopScorers scorers={topScorers} />}

      {tab === "teams" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {teams.map((t) => (
            <Card key={t._id} className="p-5">
              <span
                className="inline-block size-3 rounded-full"
                style={{ background: t.color ?? "#203FD7" }}
              />
              <p className="mt-3 font-display font-bold">{t.name}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Seed {t.seed ?? "—"}
                {t.group ? ` · Group ${t.group}` : ""}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
