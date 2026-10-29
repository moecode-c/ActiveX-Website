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
  Select,
  Tabs,
  Textarea,
} from "@/components/ui";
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
    <div className="space-y-8">
      {/* Leadership */}
      <div>
        <div className="flex flex-wrap justify-center gap-4">
          {presidents.map((p) => (
            <Card key={p._id} className="w-56 p-5 text-center">
              <Avatar name={p.name} src={p.avatar} size={56} ring="#FED501" className="mx-auto" />
              <p className="mt-3 font-display font-bold">{p.name}</p>
              <Chip color="#FED501" className="mx-auto mt-2">
                <Crown className="size-3" />
                President
              </Chip>
            </Card>
          ))}
          {!presidents.length && (
            <Card className="w-56 border-dashed p-5 text-center text-sm text-[var(--text-muted)]">
              No President assigned
            </Card>
          )}
        </div>

        {Boolean(vps.length) && (
          <>
            <div className="mx-auto my-4 h-6 w-px bg-[var(--border-strong)]" />
            <div className="flex flex-wrap justify-center gap-3">
              {vps.map((v) => (
                <Card key={v._id} className="w-48 p-4 text-center">
                  <Avatar name={v.name} src={v.avatar} size={44} ring="#203FD7" className="mx-auto" />
                  <p className="mt-2.5 truncate text-sm font-semibold">{v.name}</p>
                  <Chip color="#203FD7" className="mx-auto mt-1.5">
                    <Star className="size-3" />
                    Vice President
                  </Chip>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mx-auto h-6 w-px bg-[var(--border-strong)]" />

      {/* Departments */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {departments.map((d) => {
          const own = active.filter((m) => m.department === d._id);
          const head = own.find((m) => m.role === "head");
          const coHeads = own.filter((m) => m.role === "co_head");
          const plain = own.filter((m) => m.role === "member");

          return (
            <Card key={d._id} className="overflow-hidden">
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ background: `color-mix(in srgb, ${d.color} 12%, transparent)` }}
              >
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: d.color }} />
                  <span className="font-display text-sm font-bold">{d.name}</span>
                </span>
                <span className="text-xs tabular-nums text-[var(--text-muted)]">
                  {own.length} members
                </span>
              </div>

              <div className="space-y-4 p-4">
                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Head · one only
                  </p>
                  {head ? (
                    <div className="flex items-center gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-2.5">
                      <Avatar name={head.name} src={head.avatar} size={32} ring={d.color} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{head.name}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">{head.email}</span>
                      </span>
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed border-[var(--border)] p-2.5 text-center text-xs text-[var(--text-muted)]">
                      No Head assigned
                    </p>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Co-Heads · {coHeads.length}
                  </p>
                  {coHeads.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {coHeads.map((c) => (
                        <span
                          key={c._id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] py-0.5 pl-0.5 pr-2.5"
                        >
                          <Avatar name={c.name} src={c.avatar} size={20} />
                          <span className="text-xs font-medium">{c.name}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">None yet.</p>
                  )}
                </div>

                {Boolean(plain.length) && (
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Members · {plain.length}
                    </p>
                    <div className="flex -space-x-2">
                      {plain.slice(0, 10).map((m) => (
                        <Avatar
                          key={m._id}
                          name={m.name}
                          src={m.avatar}
                          size={26}
                          className="ring-2 ring-[var(--bg-elevated)]"
                        />
                      ))}
                      {plain.length > 10 && (
                        <span className="flex size-[26px] items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[10px] font-bold ring-2 ring-[var(--bg-elevated)]">
                          +{plain.length - 10}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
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
        <h2 className="font-display font-bold">Assign a role</h2>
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
                  type="button"
                  onClick={() => setRole(r)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-sm font-medium transition-all active:scale-[0.98]",
                    role === r
                      ? "border-ax-blue bg-ax-blue text-white"
                      : "border-[var(--border-strong)] hover:border-ax-blue-300",
                  )}
                >
                  {ROLE_LABEL[r]}
                </button>
              ))}
            </div>
          </Field>

          <Field
            label="Department"
            required={!clubWide}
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
            className="mt-5 w-full"
            disabled={!userId || pending}
            icon={<UserCog className="size-4" />}
            onClick={() => setConfirm(true)}
          >
            Assign {ROLE_LABEL[role]}
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display font-bold">What each role can do</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Departments all have the same capabilities — only the role level changes what&apos;s
          available.
        </p>

        <div className="mt-5 space-y-4">
          <RoleCard
            icon={Crown}
            color="#FED501"
            name="President"
            scope="Club-wide"
            items={[
              "Everything below",
              "Assign Vice Presidents",
              "Edit XP rules and level thresholds",
              "Start and reset seasons",
              "Club settings",
            ]}
          />
          <RoleCard
            icon={Star}
            color="#203FD7"
            name="Vice President"
            scope="Club-wide"
            items={[
              "Everything a Head can do",
              "Assign Heads and Co-Heads",
              "Create and rename departments",
              "Move, suspend and reset members",
              "View the audit log",
            ]}
          />
          <RoleCard
            icon={Shield}
            color="#4C66E3"
            name="Head & Co-Head"
            scope="One department"
            items={[
              "Decide applications",
              "Create events and upload media",
              "Scan QR attendance",
              "Post announcements",
              "Award XP, run tournaments, trivia, sponsors",
            ]}
          />
          <RoleCard
            icon={Users}
            color="#6B7490"
            name="Member"
            scope="One department"
            items={["No admin access", "Dashboard, events, leaderboard and trivia"]}
          />
        </div>

        <p className="mt-5 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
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
        confirmLabel="Assign role"
        loading={pending}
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
    <div className="rounded-xl border border-[var(--border)] p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2">
          <span
            className="flex size-7 items-center justify-center rounded-lg"
            style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
          >
            <Icon className="size-4" />
          </span>
          <span className="font-display text-sm font-bold">{name}</span>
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
                  <span className="font-display font-bold">{d.name}</span>
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(d)}
                    aria-label={`Edit ${d.name}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    onClick={() => setArchiving(d)}
                    aria-label={`Archive ${d.name}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Archive className="size-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                {d.description || "No description yet."}
              </p>
              <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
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
              variant="ghost"
              onClick={() => {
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
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="size-10 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-transparent"
            />
            <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </div>
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiving)}
        onClose={() => setArchiving(null)}
        title={`Archive ${archiving?.name}?`}
        message="It disappears from the site and from new assignments. Members must be moved out first."
        confirmLabel="Archive"
        danger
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
