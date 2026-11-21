"use client";

import * as React from "react";
import { ScrollText, Search } from "lucide-react";
import { Avatar, Chip, EmptyState, Input, Select, TableWrap, Td, Th } from "@/components/ui";
import { formatDate, formatTime, relativeTime } from "@/lib/utils";
import type { AuditRowVM } from "@/lib/admin-queries";

const ACTION_COLOR: Record<string, string> = {
  application: "#203FD7",
  role: "#FED501",
  member: "#7C5CD6",
  event: "#2F8FD8",
  xp: "#FF4D2D",
  badge: "#4C9F70",
  tournament: "#E07B39",
  match: "#E07B39",
  quiz: "#7C5CD6",
  announcement: "#2F8FD8",
  sponsor: "#4C9F70",
  season: "#FED501",
  settings: "#6B7490",
  department: "#6B7490",
  team: "#E07B39",
};

export function AuditTable({ rows }: { rows: AuditRowVM[] }) {
  const [q, setQ] = React.useState("");
  const [group, setGroup] = React.useState("all");

  const groups = React.useMemo(
    () => [...new Set(rows.map((r) => r.action.split(".")[0]))].sort(),
    [rows],
  );

  const filtered = rows.filter((r) => {
    if (group !== "all" && !r.action.startsWith(group)) return false;
    if (q) {
      const hay = `${r.actorName} ${r.action} ${r.summary}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2.5">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search who, what, or the summary…"
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter by action" value={group} onChange={(e) => setGroup(e.target.value)} className="w-auto min-w-40">
          <option value="all">All actions</option>
          {groups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={<ScrollText className="size-6" />}
          title="Nothing logged yet"
          description="Admin actions appear here as the board uses the dashboard."
        />
      ) : (
        <TableWrap>
          <table className="w-full">
            <thead className="border-b-2 border-[var(--border)] bg-[var(--bg-subtle)]">
              <tr>
                <Th className="w-44">When</Th>
                <Th className="w-44">Who</Th>
                <Th className="w-40">Action</Th>
                <Th>Summary</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => {
                const prefix = r.action.split(".")[0];
                return (
                  <tr
                    key={r._id ?? i}
                    className="border-b-2 border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--bg-subtle)]"
                  >
                    <Td>
                      <span className="block text-sm">{formatDate(r.createdAt)}</span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatTime(r.createdAt)} · {relativeTime(r.createdAt)}
                      </span>
                    </Td>
                    <Td>
                      <span className="flex items-center gap-2">
                        <Avatar name={r.actorName || "System"} size={26} />
                        <span className="truncate text-sm font-medium">
                          {r.actorName || "System"}
                        </span>
                      </span>
                    </Td>
                    <Td>
                      <Chip color={ACTION_COLOR[prefix] ?? "#6B7490"} dot>
                        {r.action}
                      </Chip>
                    </Td>
                    <Td className="text-sm text-[var(--text-muted)]">{r.summary}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
