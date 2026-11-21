"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Copy,
  Download,
  KeyRound,
  Lock,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Terminal,
  UserPlus,
  UserX,
  X,
  Zap,
} from "lucide-react";
import QRCode from "react-qr-code";
import {
  Avatar,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Input,
  Select,
  Stat,
  TableWrap,
  Tabs,
  Td,
  Textarea,
  Th,
} from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { Flame } from "@/components/brand";
import {
  awardXpManually,
  createMemberManually,
  moveMemberToDepartment,
  recomputeMemberStats,
  resetMemberPassword,
  setAccountPassword,
  setMemberStatus,
  setMembershipTrack,
  updateAccount,
} from "@/app/actions/members";
import {
  DEFAULT_LEVELS,
  DELEGATE,
  ROLE_LABEL,
  ROLES,
  canActOnRole,
  canAssignRole,
  isClubWide,
  isDelegateTrack,
  isDev,
  levelFor,
  type Role,
} from "@/lib/constants";
import { compactNumber, formatDate, readableColor } from "@/lib/utils";
import type { MemberRowVM } from "@/lib/admin-queries";
import type { DepartmentVM } from "@/lib/types";

/** Select value standing in for the delegate track rather than a department. */
const AS_DELEGATE = "__delegate";

/** The Admin Dev seat is only offered to someone who already holds it. */
function rolesVisibleTo(viewerRole: Role) {
  return ROLES.filter((r) => !isDev(r) || isDev(viewerRole));
}

/** Narrower than what they can see: filtering by a role is not handing it out. */
function rolesAssignableBy(viewerRole: Role) {
  return ROLES.filter((r) => canAssignRole(viewerRole, r));
}

const ACCOUNT_STATUSES = ["active", "applicant", "suspended", "alumni", "deactivated"];

const STATUS_COLOR: Record<string, string> = {
  active: "#4C9F70",
  suspended: "#FF4D6D",
  alumni: "#7C5CD6",
  deactivated: "#6B7490",
};

export function MembersTable({
  members,
  departments,
  canModify,
  viewerRole,
  canEditAccounts,
}: {
  members: MemberRowVM[];
  departments: DepartmentVM[];
  canModify: boolean;
  /** Drives what the role pickers offer and which accounts are editable. */
  viewerRole: Role;
  /** True for Admin Dev: the whole record is editable, on any account. */
  canEditAccounts: boolean;
}) {
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("active");
  const [dept, setDept] = React.useState("all");
  const [role, setRole] = React.useState("all");
  const [selected, setSelected] = React.useState<MemberRowVM | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return members.filter((m) => {
      if (status !== "all" && m.status !== status) return false;
      if (dept !== "all" && m.department !== dept) return false;
      if (role !== "all" && m.role !== role) return false;
      if (term) {
        const hay = `${m.name} ${m.email} ${m.studentId} ${m.username}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [members, q, status, dept, role]);

  const views = [
    { key: "all", label: "Everyone", fn: () => true },
    { key: "board", label: "Board only", fn: (m: MemberRowVM) => m.role !== "member" },
    { key: "dormant", label: "Dormant 3+ weeks", fn: (m: MemberRowVM) => m.streakWeeks === 0 },
    { key: "elite", label: "Elite", fn: (m: MemberRowVM) => m.xpLifetime >= 12000 },
  ];
  const [view, setView] = React.useState("all");
  const rows = filtered.filter(views.find((v) => v.key === view)?.fn ?? (() => true));

  function exportCsv() {
    const headers = [
      "Name",
      "Email",
      "Student ID",
      "Role",
      "Department",
      "Status",
      "Lifetime XP",
      "Season XP",
      "Streak",
      "Attendance",
      "Joined",
    ];
    const escape = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [
      headers.join(","),
      ...rows.map((m) =>
        [
          m.name,
          m.email,
          m.studentId,
          ROLE_LABEL[m.role as Role] ?? m.role,
          m.departmentName ?? (isDelegateTrack(m.membership) ? DELEGATE.singular : ""),
          m.status,
          m.xpLifetime,
          m.xpSeason,
          m.streakWeeks,
          m.attendanceCount,
          formatDate(m.joinedAt),
        ]
          .map(escape)
          .join(","),
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `activex-members-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const stats = {
    total: members.filter((m) => m.status === "active").length,
    board: members.filter((m) => m.role !== "member" && m.status === "active").length,
    streaks: members.filter((m) => m.streakWeeks > 0).length,
    dormant: members.filter((m) => m.status === "active" && m.streakWeeks === 0).length,
  };

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Active members" value={stats.total} accent="#203FD7" />
        <Stat label="On the board" value={stats.board} accent="#FED501" />
        <Stat label="Holding a streak" value={stats.streaks} accent="#FF4D2D" />
        <Stat label="Dormant" value={stats.dormant} accent="#6B7490" />
      </div>

      <div className="mb-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={views.map((v) => ({ key: v.key, label: v.label }))} active={view} onChange={setView} />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" icon={<Download className="size-3.5" />} onClick={exportCsv}>
              Export
            </Button>
            {canModify && (
              <Button
                variant="spark" size="sm" icon={<UserPlus className="size-3.5" />}
                onClick={() => setAddOpen(true)}
              >
                Add member
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, student ID…" className="pl-9"
            />
          </div>
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto">
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="alumni">Alumni</option>
            <option value="deactivated">Deactivated</option>
            <option value="all">Any status</option>
          </Select>
          <Select aria-label="Filter by department" value={dept} onChange={(e) => setDept(e.target.value)} className="w-auto">
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)} className="w-auto">
            <option value="all">All roles</option>
            {rolesVisibleTo(viewerRole).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {!rows.length ? (
        <EmptyState title="No members match" description="Loosen the filters or clear the search." />
      ) : (
        <TableWrap>
          <table className="w-full">
            <thead className="border-b-2 border-[var(--border)] bg-[var(--bg-subtle)]">
              <tr>
                <Th>Member</Th>
                <Th className="hidden sm:table-cell">Role</Th>
                <Th className="hidden md:table-cell">Department</Th>
                <Th className="hidden lg:table-cell">Level</Th>
                <Th className="hidden lg:table-cell text-center">Streak</Th>
                <Th className="text-right">Season XP</Th>
                <Th className="hidden xl:table-cell">Status</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const { level } = levelFor(m.xpLifetime, DEFAULT_LEVELS);
                return (
                  <tr
                    key={m._id}
                    onClick={() => setSelected(m)}
                    className="cursor-pointer border-b-2 border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--bg-subtle)]"
                  >
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={m.name} src={m.avatar} size={34} ring={level.color} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{m.name}</span>
                          <span className="block truncate text-[11px] text-[var(--text-muted)]">
                            {m.studentId || m.email}
                          </span>
                        </span>
                      </span>
                    </Td>
                    <Td className="hidden sm:table-cell">
                      <Chip color={m.role === "member" ? undefined : "#203FD7"}>
                        {ROLE_LABEL[m.role as Role] ?? m.role}
                      </Chip>
                    </Td>
                    <Td className="hidden md:table-cell">
                      {m.departmentName ? (
                        <Chip color={m.departmentColor}>{m.departmentName}</Chip>
                      ) : isDelegateTrack(m.membership) ? (
                        <Chip color={DELEGATE.color}>{DELEGATE.singular}</Chip>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">Club-wide</span>
                      )}
                    </Td>
                    <Td className="hidden lg:table-cell">
                      <span className="text-sm font-medium" style={{ color: readableColor(level.color) }}>
                        {level.name}
                      </span>
                    </Td>
                    <Td className="hidden lg:table-cell text-center">
                      <span className="inline-flex items-center gap-1 text-sm tabular-nums">
                        <Flame weeks={m.streakWeeks} size={16} />
                        {m.streakWeeks}
                      </span>
                    </Td>
                    <Td className="text-right ax-figure">
                      {compactNumber(m.xpSeason)}
                    </Td>
                    <Td className="hidden xl:table-cell">
                      <Chip color={STATUS_COLOR[m.status]} dot>
                        {m.status}
                      </Chip>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}

      <MemberDrawer
        member={selected}
        departments={departments}
        canModify={canModify}
        viewerRole={viewerRole}
        canEditAccounts={canEditAccounts}
        onClose={() => setSelected(null)}
      />

      <AddMemberModal
        open={addOpen}
        departments={departments}
        viewerRole={viewerRole}
        onClose={() => setAddOpen(false)}
      />
    </>
  );
}

/* ── Drawer ────────────────────────────────────────────────── */

function MemberDrawer({
  member,
  departments,
  canModify,
  viewerRole,
  canEditAccounts,
  onClose,
}: {
  member: MemberRowVM | null;
  departments: DepartmentVM[];
  canModify: boolean;
  viewerRole: Role;
  canEditAccounts: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [xpAmount, setXpAmount] = React.useState(50);
  const [xpReason, setXpReason] = React.useState("");
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);
  const [confirmSuspend, setConfirmSuspend] = React.useState(false);
  const [showQr, setShowQr] = React.useState(false);

  if (!member) return null;

  const { level, next, progress } = levelFor(member.xpLifetime, DEFAULT_LEVELS);
  // An Admin Dev account is out of everyone else's reach, so the management
  // controls go read-only rather than failing on submit.
  const locked = !canActOnRole(viewerRole, member.role);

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
            className="relative flex h-full w-full max-w-lg flex-col border-l-2 border-[var(--border)] bg-[var(--bg-elevated)]" initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-start justify-between gap-4 border-b-2 border-[var(--border)] p-5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={member.name} src={member.avatar} size={48} ring={level.color} />
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg">{member.name}</h2>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {ROLE_LABEL[member.role as Role]}
                    {member.departmentName ? ` · ${member.departmentName}` : ""}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close" className="p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {/* Progress */}
              <Card className="p-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                      Level
                    </p>
                    <p className="font-display text-xl" style={{ color: readableColor(level.color) }}>
                      {level.name}
                    </p>
                  </div>
                  <p className="text-right text-sm tabular-nums">
                    <span className="font-display text-lg">
                      {member.xpLifetime.toLocaleString()}
                    </span>
                    <span className="block text-[11px] text-[var(--text-muted)]">lifetime XP</span>
                  </p>
                </div>
                <div className="mt-3 h-2.5 border-2 border-[var(--border)] bg-[var(--bg-subtle)]">
                  <div
                    className="h-full transition-[width] duration-700"
                    style={{ width: `${progress}%`, background: level.color }}
                  />
                </div>
                {next && (
                  <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                    {(next.minXp - member.xpLifetime).toLocaleString()} XP to {next.name}
                  </p>
                )}
              </Card>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Season XP", value: compactNumber(member.xpSeason) },
                  { label: "Streak", value: `${member.streakWeeks}w` },
                  { label: "Check-ins", value: member.attendanceCount },
                  { label: "Volunteer", value: `${member.volunteerHours}h` },
                ].map((s) => (
                  <div key={s.label} className="bg-[var(--bg-subtle)] p-3 text-center">
                    <p className="ax-figure text-lg">{s.value}</p>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Details
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {[
                    ["Email", member.email],
                    ["Student ID", member.studentId || "—"],
                    ["Phone", member.phone || "—"],
                    ["Joined", formatDate(member.joinedAt)],
                  ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <dt className="text-[11px] text-[var(--text-muted)]">{k}</dt>
                      <dd className="mt-0.5 truncate text-sm font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <Button
                  variant="outline" size="sm" className="mt-4" icon={<QrCode className="size-3.5" />}
                  onClick={() => setShowQr(true)}
                >
                  Member QR code
                </Button>
              </div>

              {/* Award XP */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Award or revoke XP
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline" size="sm" onClick={() => setXpAmount((v) => v - 25)}
                    icon={<Minus className="size-3.5" />}
                  />
                  <Input
                    type="number" value={xpAmount}
                    onChange={(e) => setXpAmount(Number(e.target.value))}
                    className="text-center"
                  />
                  <Button
                    variant="outline" size="sm" onClick={() => setXpAmount((v) => v + 25)}
                    icon={<Plus className="size-3.5" />}
                  />
                </div>
                <Textarea
                  value={xpReason}
                  onChange={(e) => setXpReason(e.target.value)}
                  placeholder="Reason — this goes in the ledger permanently" className="mt-2.5 min-h-16"
                />
                <Button
                  variant="spark" className="mt-2.5 w-full" loading={pending}
                  disabled={!xpReason.trim()}
                  icon={<Zap className="size-4" />}
                  onClick={() =>
                    run(async () => {
                      const res = await awardXpManually(member._id, xpAmount, xpReason);
                      if (res.ok) setXpReason("");
                      return res;
                    })
                  }
                >
                  {xpAmount >= 0 ? `Award ${xpAmount} XP` : `Revoke ${Math.abs(xpAmount)} XP`}
                </Button>
              </div>

              {canEditAccounts && <AccountEditor member={member} />}

              {canModify && locked && (
                <p className="flex items-start gap-2 border-2 border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
                  <Lock className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    {member.name} holds {ROLE_LABEL.dev}. Only another {ROLE_LABEL.dev} can move,
                    suspend or reset that account.
                  </span>
                </p>
              )}

              {canModify && !locked && (
                <div>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Management
                  </h3>
                  <Field
                    label="Where they belong" optional={false} hint={
                      isDelegateTrack(member.membership)
                        ? `A delegate keeps their XP, badges and streak — moving them into a department only changes where they work.`
                        : undefined
                    }
                  >
                    <Select
                      value={
                        isDelegateTrack(member.membership)
                          ? AS_DELEGATE
                          : (member.department ?? "")
                      }
                      disabled={isClubWide(member.role)}
                      onChange={(e) =>
                        run(() =>
                          e.target.value === AS_DELEGATE
                            ? setMembershipTrack(member._id, "delegate")
                            : moveMemberToDepartment(member._id, e.target.value),
                        )
                      }
                    >
                      <option value="">Club-wide (no department)</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                      <option value={AS_DELEGATE}>{DELEGATE.singular} — no department</option>
                    </Select>
                  </Field>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline" size="sm" loading={pending}
                      icon={<KeyRound className="size-3.5" />}
                      onClick={() =>
                        run(async () => {
                          const res = await resetMemberPassword(member._id);
                          if (res.ok && res.password) setTempPassword(res.password);
                          return res;
                        })
                      }
                    >
                      Reset password
                    </Button>
                    <Button
                      variant="outline" size="sm" loading={pending}
                      icon={<RefreshCw className="size-3.5" />}
                      onClick={() => run(() => recomputeMemberStats(member._id))}
                    >
                      Recompute stats
                    </Button>
                    <Button
                      variant="danger" size="sm" icon={<UserX className="size-3.5" />}
                      onClick={() => setConfirmSuspend(true)}
                    >
                      {member.status === "suspended" ? "Reinstate" : "Suspend"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      </AnimatePresence>

      {/* Temp password */}
      <Modal
        open={Boolean(tempPassword)}
        onClose={() => setTempPassword(null)}
        title="Temporary password" description="Copy this and send it to them yourself — ActiveX has no email service." size="sm"
      >
        <div className="flex items-center justify-between gap-3 border-2 border-dashed border-ax-blue-300 bg-ax-blue-50 p-4 dark:bg-ax-ink-700">
          <code className="font-display text-lg tracking-wider">{tempPassword}</code>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(tempPassword ?? "");
              toast("Copied.", "success");
            }}
            className="text-[var(--text-muted)] hover:text-ax-blue dark:hover:text-ax-blue-300" aria-label="Copy password"
          >
            <Copy className="size-4" />
          </button>
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          They&apos;ll be asked to change it after logging in.
        </p>
      </Modal>

      {/* QR */}
      <Modal
        open={showQr}
        onClose={() => setShowQr(false)}
        title={`${member.name}'s QR code`}
        description="Scan this at the door to check them in." size="sm"
      >
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="bg-white p-5">
            <QRCode value={member.qrCode || member.username} size={180} />
          </div>
          <code className="text-sm text-[var(--text-muted)]">
            {member.qrCode || member.username}
          </code>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmSuspend}
        onClose={() => setConfirmSuspend(false)}
        title={member.status === "suspended" ? "Reinstate member?" : "Suspend member?"}
        message={
          member.status === "suspended"
            ? `${member.name} will be able to log in and register again.`
            : `${member.name} will not be able to log in. Their XP, badges and history are kept.`
        }
        confirmLabel={member.status === "suspended" ? "Reinstate" : "Suspend"}
        danger={member.status !== "suspended"}
        loading={pending}
        onConfirm={() =>
          run(async () => {
            const res = await setMemberStatus(
              member._id,
              member.status === "suspended" ? "active" : "suspended",
            );
            if (res.ok) setConfirmSuspend(false);
            return res;
          })
        }
      />
    </>
  );
}

/* ── Account editor (Admin Dev) ─────────────────────────────────
   The club's own controls each edit one facet of a member — their role,
   their department, their status. This edits the record itself, on any
   account including the President's, which is why it only renders for
   someone holding "accounts.edit_any". */

function AccountEditor({ member }: { member: MemberRowVM }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [password, setPassword] = React.useState("");
  const blank = React.useCallback(
    () => ({
      name: member.name,
      email: member.email,
      username: member.username,
      studentId: member.studentId ?? "",
      phone: member.phone ?? "",
      status: member.status,
    }),
    [member],
  );
  const [form, setForm] = React.useState(blank);

  // The drawer keeps one instance alive across rows, so reload on the switch.
  React.useEffect(() => setForm(blank()), [blank]);

  const dirty = JSON.stringify(form) !== JSON.stringify(blank());

  function save() {
    startTransition(async () => {
      const res = await updateAccount(member._id, form);
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        router.refresh();
      } else {
        toast(res.error ?? "Something went wrong.", "error");
      }
    });
  }

  function applyPassword() {
    startTransition(async () => {
      const res = await setAccountPassword(member._id, password);
      if (res.ok) {
        toast(res.message ?? "Password set.", "success");
        setPassword("");
      } else {
        toast(res.error ?? "Something went wrong.", "error");
      }
    });
  }

  return (
    <div className="border-2 border-ax-ink bg-[var(--bg-subtle)] p-4 dark:border-ax-yellow/40">
      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
        <Terminal className="size-3.5 text-ax-blue dark:text-ax-blue-300" />
        Edit account
        <Chip color="#FED501">{ROLE_LABEL.dev}</Chip>
      </h3>
      <p className="mt-2 text-xs text-[var(--text-muted)]">
        Rewrites the record itself — any account, {ROLE_LABEL.president} included. Every save
        lands in the audit log.
      </p>

      <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
        <Field label="Full name" required className="sm:col-span-2">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Email" required>
          <Input
            type="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Username" required hint="Their public profile URL.">
          <Input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </Field>
        <Field label="Student ID">
          <Input
            value={form.studentId}
            onChange={(e) => setForm({ ...form, studentId: e.target.value })}
          />
        </Field>
        <Field label="Phone">
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="Status" required className="sm:col-span-2">
          <Select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {ACCOUNT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Button
        className="w-full" loading={pending}
        disabled={!dirty}
        icon={<Save className="size-4" />}
        onClick={save}
      >
        {dirty ? "Save account" : "No changes"}
      </Button>

      <Field
        label="Set a password" className="mt-5" hint="Replaces their password with exactly this. They are not asked to change it."
      >
        <div className="flex gap-2">
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters" autoComplete="new-password"
          />
          <Button
            variant="outline" loading={pending}
            disabled={password.length < 8}
            icon={<KeyRound className="size-4" />}
            onClick={applyPassword}
          >
            Set
          </Button>
        </div>
      </Field>
    </div>
  );
}

/* ── Add member ────────────────────────────────────────────── */

function AddMemberModal({
  open,
  departments,
  viewerRole,
  onClose,
}: {
  open: boolean;
  departments: DepartmentVM[];
  viewerRole: Role;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [password, setPassword] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    studentId: "",
    phone: "",
    departmentId: departments[0]?._id ?? "",
    role: "member" as Role,
  });

  function submit() {
    startTransition(async () => {
      const asDelegate = form.departmentId === AS_DELEGATE;
      const res = await createMemberManually({
        ...form,
        departmentId: asDelegate ? "" : form.departmentId,
        membership: asDelegate ? "delegate" : "department",
      });
      if (res.ok) {
        toast(res.message ?? "Added.", "success");
        if (res.password) setPassword(res.password);
        setForm({ ...form, name: "", email: "", studentId: "", phone: "" });
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    });
  }

  return (
    <>
      <Modal
        open={open && !password}
        onClose={onClose}
        title="Add a member manually" description="For people who join without applying. A temporary password is generated for you to pass on." footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="spark" loading={pending}
              disabled={!form.name || !form.email}
              onClick={submit}
            >
              Create account
            </Button>
          </>
        }
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Full name" required className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="MIU email" required>
            <Input
              type="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Student ID">
            <Input
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Role" required>
            <Select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              {rolesAssignableBy(viewerRole).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Where they belong" required={!isClubWide(form.role)}
            className="sm:col-span-2" hint={
              isClubWide(form.role)
                ? `${ROLE_LABEL[form.role]}s are club-wide — no department.`
                : form.departmentId === AS_DELEGATE
                  ? DELEGATE.description
                  : undefined
            }
          >
            <Select
              value={form.departmentId}
              disabled={isClubWide(form.role)}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            >
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
              {/* A delegate holds no club post, so only Members can be one. */}
              {form.role === "member" && (
                <option value={AS_DELEGATE}>{DELEGATE.singular} — no department</option>
              )}
            </Select>
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(password)}
        onClose={() => {
          setPassword(null);
          onClose();
        }}
        title="Account created" description="Copy the temporary password and send it to them." size="sm"
      >
        <div className="flex items-center justify-between gap-3 border-2 border-dashed border-ax-blue-300 bg-ax-blue-50 p-4 dark:bg-ax-ink-700">
          <code className="font-display text-lg tracking-wider">{password}</code>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(password ?? "");
              toast("Copied.", "success");
            }}
            className="text-[var(--text-muted)] hover:text-ax-blue dark:hover:text-ax-blue-300" aria-label="Copy password"
          >
            <Copy className="size-4" />
          </button>
        </div>
      </Modal>
    </>
  );
}
