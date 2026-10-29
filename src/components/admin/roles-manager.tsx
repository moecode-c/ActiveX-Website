"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, Crown, Pencil, Plus, Shield, Star, UserCog, Users } from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  Chip,
  Field,
  Input,
  PanelHead,
  Select,
  Tabs,
  Textarea,
} from "@/components/ui";
import { HazardRule } from "@/components/kinetic";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { DangerNote } from "@/components/admin/shell";
import {
  archiveDepartment,
  assignRole,
  saveDepartment,
} from "@/app/actions/members";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { MemberRowVM } from "@/lib/admin-queries";
import type { DepartmentVM } from "@/lib/types";

export function RolesManager({
  members,
  departments,
}: {
  members: MemberRowVM[];
  departments: DepartmentVM[];
}) {
  const [tab, setTab] = React.useState("chart");

  return (
    <>
      <Tabs
        tabs={[
          { key: "chart", label: "Org chart" },
          { key: "assign", label: "Assign roles" },
          { key: "departments", label: "Departments", count: departments.length },
        ]}
        active={tab}
        onChange={setTab}
        className="mb-6"
      />

      {tab === "chart" && <OrgChart members={members} departments={departments} />}
      {tab === "assign" && <AssignPanel members={members} departments={departments} />}
      {tab === "departments" && <DepartmentsPanel departments={departments} members={members} />}
    </>
  );
}

/* ── Org chart ─────────────────────────────────────────────── */

function OrgChart({
  members,
  departments,
}: {
  members: MemberRowVM[];
  departments: DepartmentVM[];
}) {
  const active = members.filter((m) => m.status === "active");
  const presidents = active.filter((m) => m.role === "president");
  const vps = active.filter((m) => m.role === "vice_president");

  return (
    <div className="space-y-9">
      {/* ── Club-wide leadership, on ink ─────────────────── */}
      <div className="relative overflow-hidden border-2 border-[var(--border)] bg-ax-ink text-white shadow-[3px_3px_0_0_var(--edge)]">
        <div aria-hidden className="ax-stripes-diagonal absolute inset-0 text-white/[0.05]" />

        <div className="relative p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="ax-label text-[10px] text-ax-yellow">Club-wide</span>
            <span aria-hidden className="h-0.5 flex-1 bg-white/20" />
            <span className="ax-label text-[10px] text-white/50">No department</span>
          </div>

          <div className="mt-6 grid gap-7 lg:grid-cols-[auto_1fr] lg:gap-10">
            <div>
              <p className="ax-label flex items-center gap-1.5 text-[9px] text-white/50">
                <Crown className="size-3 text-ax-yellow" />
                President · one only
              </p>
              {presidents.length ? (
                presidents.map((p) => (
                  <div key={p._id} className="mt-3.5 flex items-center gap-3.5">
                    <Avatar name={p.name} src={p.avatar} size={54} ring="#FED501" />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-3xl leading-none">
                        {p.name}
                      </span>
                      <span className="ax-label mt-2 block truncate text-[9px] text-white/55">
                        {p.email}
                      </span>
                    </span>
                  </div>
                ))
              ) : (
                <p className="ax-label mt-3.5 inline-block border-2 border-dashed border-white/25 px-4 py-3 text-[9px] text-white/55">
                  No President assigned
                </p>
              )}
            </div>

            <div className="min-w-0">
              <p className="ax-label flex items-center gap-1.5 text-[9px] text-white/50">
                <Star className="size-3 text-ax-blue-300" />
                Vice Presidents · {vps.length}
              </p>
              {vps.length ? (
                <div className="mt-3.5 flex flex-wrap gap-2.5">
                  {vps.map((v) => (
                    <span
                      key={v._id}
                      className="flex items-center gap-2.5 border-2 border-white/25 py-1.5 pl-1.5 pr-3.5"
                    >
                      <Avatar name={v.name} src={v.avatar} size={30} />
                      <span className="font-condensed text-base font-semibold">{v.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="ax-label mt-3.5 text-[9px] text-white/40">None yet</p>
              )}
            </div>
          </div>
        </div>

        <HazardRule height={6} />
      </div>

      {/* ── Departments, as an editorial list ────────────── */}
      <div>
        <PanelHead
          title="Departments"
          action={
            <span className="ax-label shrink-0 text-[10px] text-[var(--text-muted)]">
              {departments.length} · one Head each
            </span>
          }
        />

        <div className="border-t-2 border-[var(--border)]">
          {departments.map((d, i) => {
            const own = active.filter((m) => m.department === d._id);
            const head = own.find((m) => m.role === "head");
            const coHeads = own.filter((m) => m.role === "co_head");
            const plain = own.filter((m) => m.role === "member");

            return (
              <div
                key={d._id}
                className="group relative overflow-hidden border-b-2 border-[var(--border)]"
              >
                {/* the department colour runs down the edge, then washes across */}
                <span aria-hidden className="absolute inset-y-0 left-0 w-2" style={{ background: d.color }} />
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-0 transition-[width] duration-300 ease-out group-hover:w-full"
                  style={{ background: d.color, opacity: 0.1 }}
                />

                <div className="relative flex flex-col gap-5 py-5 pl-6 pr-2 lg:flex-row lg:items-center lg:gap-7">
                  <div className="flex min-w-0 flex-1 items-start gap-4 sm:gap-5">
                    <span
                      className="ax-figure w-11 shrink-0 text-3xl sm:text-4xl"
                      style={{ color: d.color }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-2xl leading-none sm:text-3xl">{d.name}</h3>

                      {head ? (
                        <div className="mt-3.5 flex items-center gap-2.5">
                          <Avatar name={head.name} src={head.avatar} size={30} ring={d.color} />
                          <span className="min-w-0">
                            <span className="ax-label block text-[9px] text-[var(--text-muted)]">
                              Head
                            </span>
                            <span className="block truncate font-condensed text-base font-semibold leading-tight">
                              {head.name}
                            </span>
                          </span>
                        </div>
                      ) : (
                        <p className="ax-label mt-3.5 inline-block border-2 border-dashed border-[var(--border-soft)] px-3 py-2 text-[9px] text-[var(--text-muted)]">
                          No Head assigned
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 lg:w-60">
                    <p className="ax-label text-[9px] text-[var(--text-muted)]">
                      Co-Heads · {coHeads.length}
                    </p>
                    {coHeads.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {coHeads.map((c) => (
                          <span
                            key={c._id}
                            className="flex items-center gap-1.5 border-2 border-[var(--border)] bg-[var(--bg-elevated)] py-0.5 pl-0.5 pr-2"
                          >
                            <Avatar name={c.name} src={c.avatar} size={18} />
                            <span className="font-condensed text-xs font-semibold">{c.name}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="ax-label mt-2 text-[9px] text-[var(--text-muted)]">None yet</p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    {Boolean(plain.length) && (
                      <div className="flex">
                        {plain.slice(0, 8).map((m) => (
                          <Avatar
                            key={m._id}
                            name={m.name}
                            src={m.avatar}
                            size={26}
                            className="-ml-2 first:ml-0"
                          />
                        ))}
                        {plain.length > 8 && (
                          <span className="ax-label -ml-2 flex size-[26px] items-center justify-center border-2 border-[var(--border)] bg-[var(--bg-subtle)] text-[8px]">
                            +{plain.length - 8}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-right">
                      <span className="ax-figure block text-3xl">{own.length}</span>
                      <span className="ax-label block text-[9px] text-[var(--text-muted)]">
                        members
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Assign ────────────────────────────────────────────────── */

function AssignPanel({
  members,
  departments,
}: {
  members: MemberRowVM[];
  departments: DepartmentVM[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [userId, setUserId] = React.useState("");
  const [role, setRole] = React.useState<Role>("co_head");
  const [deptId, setDeptId] = React.useState(departments[0]?._id ?? "");
  const [confirm, setConfirm] = React.useState(false);

  const active = members.filter((m) => m.status === "active");
  const member = active.find((m) => m._id === userId);
  const clubWide = role === "president" || role === "vice_president";
  const sittingHead = active.find((m) => m.role === "head" && m.department === deptId);
  const willDemote = role === "head" && sittingHead && sittingHead._id !== userId;

  function apply() {
    startTransition(async () => {
      const res = await assignRole(userId, role, clubWide ? null : deptId);
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        setConfirm(false);
        setUserId("");
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <Card className="p-5">
        <PanelHead title="Assign a role" className="mb-2.5" />
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Roles are exclusive — one person holds exactly one. Assigning replaces whatever they held
          before.
        </p>

        <div className="mt-5">
          <Field label="Member" required>
            <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
              <option value="">Pick a member…</option>
              {active.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} — {ROLE_LABEL[m.role as Role]}
                  {m.departmentName ? ` (${m.departmentName})` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="New role" required>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button" onClick={() => setRole(r)}
                  className={cn(" border px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.98]",
                    role === r
                      ? "border-ax-blue bg-ax-blue text-white"
                      : "border-[var(--border)] hover:border-ax-blue-300",
                  )}
                >
                  {ROLE_LABEL[r]}
                </button>
              ))}
            </div>
          </Field>

          <Field
            label="Department" required={!clubWide}
            hint={
              clubWide
                ? "Presidents and Vice Presidents are club-wide and belong to no department."
                : undefined
            }
          >
            <Select
              value={deptId}
              disabled={clubWide}
              onChange={(e) => setDeptId(e.target.value)}
            >
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>

          {willDemote && (
            <DangerNote>
              <strong>{sittingHead?.name}</strong> is currently Head of this department. Only one
              Head is allowed, so they will be moved to Co-Head.
            </DangerNote>
          )}

          <Button
            className="mt-5 w-full" disabled={!userId || pending}
            icon={<UserCog className="size-4" />}
            onClick={() => setConfirm(true)}
          >
            Assign {ROLE_LABEL[role]}
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <PanelHead title="What each role can do" className="mb-2.5" />
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Departments all have the same capabilities — only the role level changes what&apos;s
          available.
        </p>

        <div className="mt-5 space-y-4">
          <RoleCard
            icon={Crown}
            color="#FED501" name="President" scope="Club-wide" items={[
              "Everything below",
              "Assign Vice Presidents",
              "Edit XP rules and level thresholds",
              "Start and reset seasons",
              "Club settings",
            ]}
          />
          <RoleCard
            icon={Star}
            color="#203FD7" name="Vice President" scope="Club-wide" items={[
              "Everything a Head can do",
              "Assign Heads and Co-Heads",
              "Create and rename departments",
              "Move, suspend and reset members",
              "View the audit log",
            ]}
          />
          <RoleCard
            icon={Shield}
            color="#4C66E3" name="Head & Co-Head" scope="One department" items={[
              "Decide applications",
              "Create events and upload media",
              "Scan QR attendance",
              "Post announcements",
              "Award XP, run tournaments, trivia, sponsors",
            ]}
          />
          <RoleCard
            icon={Users}
            color="#6B7490" name="Member" scope="One department" items={["No admin access", "Dashboard, events, leaderboard and trivia"]}
          />
        </div>

        <p className="mt-5 bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
          Head and Co-Head currently have identical permissions. The difference is the title, the
          org chart, and the one-Head-per-department rule.
        </p>
      </Card>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Make ${member?.name ?? "this member"} ${ROLE_LABEL[role]}?`}
        message={
          willDemote
            ? `${sittingHead?.name} will be moved to Co-Head, since a department can only have one Head.`
            : `They currently hold ${ROLE_LABEL[(member?.role as Role) ?? "member"]}. That role will be replaced.`
        }
        confirmLabel="Assign role" loading={pending}
        onConfirm={apply}
      />
    </div>
  );
}

function RoleCard({
  icon: Icon,
  color,
  name,
  scope,
  items,
}: {
  icon: React.ElementType;
  color: string;
  name: string;
  scope: string;
  items: string[];
}) {
  return (
    <div className="border-2 border-[var(--border)] p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2">
          <span
            className="flex size-7 items-center justify-center" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
          >
            <Icon className="size-4" />
          </span>
          <span className="font-display text-sm">{name}</span>
        </span>
        <Chip>{scope}</Chip>
      </div>
      <ul className="mt-3 space-y-1 text-xs text-[var(--text-muted)]">
        {items.map((i) => (
          <li key={i}>• {i}</li>
        ))}
      </ul>
    </div>
  );
}

/* ── Departments ───────────────────────────────────────────── */

function DepartmentsPanel({
  departments,
  members,
}: {
  departments: DepartmentVM[];
  members: MemberRowVM[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [editing, setEditing] = React.useState<DepartmentVM | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [archiving, setArchiving] = React.useState<DepartmentVM | null>(null);
  const [form, setForm] = React.useState({ name: "", description: "", color: "#203FD7" });

  function openEdit(d: DepartmentVM | null) {
    setEditing(d);
    setCreating(!d);
    setForm({
      name: d?.name ?? "",
      description: d?.description ?? "",
      color: d?.color ?? "#203FD7",
    });
  }

  function save() {
    startTransition(async () => {
      const res = await saveDepartment({ id: editing?._id, ...form });
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        setEditing(null);
        setCreating(false);
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    });
  }

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button variant="spark" icon={<Plus className="size-4" />} onClick={() => openEdit(null)}>
          New department
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((d) => {
          const count = members.filter((m) => m.department === d._id && m.status === "active").length;
          return (
            <Card key={d._id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className="size-3 rounded-full" style={{ background: d.color }} />
                  <span className="font-display">{d.name}</span>
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(d)}
                    aria-label={`Edit ${d.name}`}
                    className="p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    onClick={() => setArchiving(d)}
                    aria-label={`Archive ${d.name}`}
                    className="p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Archive className="size-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                {d.description || "No description yet."}
              </p>
              <p className="mt-4 border-t-2 border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                {count} active {count === 1 ? "member" : "members"}
              </p>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(editing) || creating}
        onClose={() => {
          setEditing(null);
          setCreating(false);
        }}
        title={editing ? `Edit ${editing.name}` : "New department"}
        footer={
          <>
            <Button
              variant="ghost" onClick={() => {
                setEditing(null);
                setCreating(false);
              }}
            >
              Cancel
            </Button>
            <Button variant="spark" loading={pending} disabled={!form.name} onClick={save}>
              Save
            </Button>
          </>
        }
      >
        <Field label="Name" required>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Description">
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What does this department actually do?"
          />
        </Field>
        <Field label="Colour" hint="Used on chips, charts and the org chart.">
          <div className="flex items-center gap-3">
            <input
              type="color" value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="size-10 cursor-pointer border-2 border-[var(--border)] bg-transparent"
            />
            <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </div>
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiving)}
        onClose={() => setArchiving(null)}
        title={`Archive ${archiving?.name}?`}
        message="It disappears from the site and from new assignments. Members must be moved out first." confirmLabel="Archive" danger
        loading={pending}
        onConfirm={() =>
          startTransition(async () => {
            const res = await archiveDepartment(archiving!._id);
            if (res.ok) {
              toast(res.message ?? "Archived.", "success");
              setArchiving(null);
              router.refresh();
            } else {
              toast(res.error, "error");
            }
          })
        }
      />
    </>
  );
}
