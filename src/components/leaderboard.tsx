"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronUp, ChevronDown, Minus, Trophy } from "lucide-react";
import { Avatar, Card, Chip, Tabs, TableWrap, Th, Td, EmptyState } from "@/components/ui";
import { Flame } from "@/components/brand";
import { Counter } from "@/components/motion";
import { cn, compactNumber } from "@/lib/utils";
import { DEFAULT_LEVELS, levelFor } from "@/lib/constants";
import type { LeaderRowData } from "@/components/cards";

const PODIUM_ORDER = [1, 0, 2]; // left to right: 2nd, 1st, 3rd
// Indexed by finishing position, not by the order above: 1st stands tallest.
const PODIUM_HEIGHT = ["h-32", "h-24", "h-16"];
const MEDAL = ["#FED501", "#C0C7D6", "#CD7F32"];

export function Podium({ rows }: { rows: LeaderRowData[] }) {
  const top = rows.slice(0, 3);
  if (top.length < 3) return null;

  return (
    <div className="flex items-end justify-center gap-3 sm:gap-6">
      {PODIUM_ORDER.map((idx, i) => {
        const row = top[idx];
        if (!row) return null;
        return (
          <motion.div
            key={row._id}
            className="flex flex-1 flex-col items-center" initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 * i, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{ maxWidth: 160 }}
          >
            <Avatar
              name={row.name}
              src={row.avatar}
              size={idx === 0 ? 64 : 52}
              ring={MEDAL[idx]}
            />
            <p className="mt-3 line-clamp-1 text-center text-sm font-semibold">{row.name}</p>
            {row.department && (
              <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">{row.department}</span>
            )}
            <div
              className={cn("mt-3 flex w-full flex-col items-center justify-center  border border-b-0",
                PODIUM_HEIGHT[idx],
              )}
              style={{
                background: `linear-gradient(to top, color-mix(in srgb, ${MEDAL[idx]} 22%, transparent), transparent)`,
                borderColor: `color-mix(in srgb, ${MEDAL[idx]} 40%, transparent)`,
              }}
            >
              <span className="font-display text-2xl font-extrabold" style={{ color: MEDAL[idx] }}>
                {row.rank}
              </span>
              <span className="mt-0.5 text-xs font-semibold tabular-nums">
                <Counter to={row.xpSeason} /> XP
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function RankChange({ change }: { change?: number }) {
  if (!change) return <Minus className="size-3.5 text-[var(--text-muted)]" />;
  const up = change > 0;
  return (
    <span
      className={cn("inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums",
        up ? "text-emerald-600" : "text-rose-500",
      )}
    >
      {up ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
      {Math.abs(change)}
    </span>
  );
}

export function LeaderboardTable({
  rows,
  currentUserId,
  showDepartment = true,
}: {
  rows: LeaderRowData[];
  currentUserId?: string;
  showDepartment?: boolean;
}) {
  if (!rows.length) {
    return (
      <EmptyState
        icon={<Trophy className="size-6" />}
        title="No one on the board yet" description="XP starts flowing as soon as members check in to their first event."
      />
    );
  }

  return (
    <TableWrap>
      <table className="w-full">
        <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <tr>
            <Th className="w-14">#</Th>
            <Th>Member</Th>
            {showDepartment && <Th className="hidden sm:table-cell">Department</Th>}
            <Th className="hidden md:table-cell">Streak</Th>
            <Th className="text-right">Season XP</Th>
            <Th className="w-12" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const isMe = currentUserId && row._id === currentUserId;
            const { level } = levelFor(row.xpLifetime ?? row.xpSeason, DEFAULT_LEVELS);
            return (
              <motion.tr
                key={row._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.025, 0.5), duration: 0.35 }}
                className={cn("border-b border-[var(--border)] transition-colors last:border-0",
                  isMe
                    ? "bg-ax-yellow-50 dark:bg-ax-ink-700"
                    : "hover:bg-[var(--bg-subtle)]",
                )}
              >
                <Td>
                  <span
                    className={cn("inline-flex size-7 items-center justify-center  font-display text-sm font-bold tabular-nums",
                      row.rank <= 3
                        ? "text-ax-ink"
                        : "bg-[var(--bg-subtle)] text-[var(--text-muted)]",
                    )}
                    style={
                      row.rank <= 3
                        ? { background: MEDAL[row.rank - 1] }
                        : undefined
                    }
                  >
                    {row.rank}
                  </span>
                </Td>
                <Td>
                  <Link
                    href={row.username ? `/profile/${row.username}` : "#"}
                    className="flex items-center gap-3 group"
                  >
                    <Avatar name={row.name} src={row.avatar} size={34} ring={level.color} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold group-hover:text-ax-blue dark:group-hover:text-ax-yellow">
                        {row.name}
                        {isMe && <span className="ml-1.5 text-xs text-ax-blue">(you)</span>}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">{level.name}</span>
                    </span>
                  </Link>
                </Td>
                {showDepartment && (
                  <Td className="hidden sm:table-cell">
                    {row.department ? (
                      <Chip color={row.departmentColor}>{row.department}</Chip>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">Board</span>
                    )}
                  </Td>
                )}
                <Td className="hidden md:table-cell">
                  <span className="inline-flex items-center gap-1 text-sm font-medium tabular-nums">
                    <Flame weeks={row.streakWeeks ?? 0} size={18} />
                    {row.streakWeeks ?? 0}w
                  </span>
                </Td>
                <Td className="text-right font-display font-bold tabular-nums">
                  {compactNumber(row.xpSeason)}
                </Td>
                <Td>
                  <RankChange change={row.change} />
                </Td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </TableWrap>
  );
}

export function LeaderboardView({
  season,
  lifetime,
  departments,
  currentUserId,
}: {
  season: LeaderRowData[];
  lifetime: LeaderRowData[];
  departments: { name: string; color: string }[];
  currentUserId?: string;
}) {
  const [scope, setScope] = React.useState("season");
  const [dept, setDept] = React.useState<string>("all");

  const base = scope === "season" ? season : lifetime;
  const rows = React.useMemo(() => {
    const filtered = dept === "all" ? base : base.filter((r) => r.department === dept);
    return filtered.map((r, i) => ({ ...r, rank: i + 1 }));
  }, [base, dept]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[
            { key: "season", label: "This season" },
            { key: "lifetime", label: "All time" },
          ]}
          active={scope}
          onChange={setScope}
        />
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          <button
            onClick={() => setDept("all")}
            className={cn("ax-label shrink-0 border-2 px-3 py-2 text-[10px] transition-all active:translate-y-0.5",
              dept === "all"
                ? "border-ax-ink bg-ax-ink text-ax-paper shadow-[3px_3px_0_0_var(--edge)]"
                : "border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text)]",
            )}
          >
            All departments
          </button>
          {departments.map((d) => (
            <button
              key={d.name}
              onClick={() => setDept(d.name)}
              className={cn("ax-label shrink-0 border-2 px-3 py-2 text-[10px] transition-all active:translate-y-0.5",
                dept === d.name
                  ? "text-white shadow-[3px_3px_0_0_var(--edge)]"
                  : "border-[var(--border-soft)] text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text)]",
              )}
              style={
                dept === d.name ? { background: d.color, borderColor: d.color } : undefined
              }
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {rows.length >= 3 && (
        <Card className="p-6 pb-0">
          <Podium rows={rows} />
        </Card>
      )}

      <LeaderboardTable rows={rows} currentUserId={currentUserId} />
    </div>
  );
}
