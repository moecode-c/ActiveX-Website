"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, Megaphone, Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import {
  Avatar,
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
  deleteAnnouncement,
  getAnnouncementReaders,
  saveAnnouncement,
  togglePin,
  type AnnouncementInput,
} from "@/app/actions/content";
import { cn, formatDate, relativeTime } from "@/lib/utils";
import type { AnnouncementVM, DepartmentVM } from "@/lib/types";

const EMPTY = {
  title: "",
  body: "",
  image: "",
  audience: "club" as "club" | "departments",
  departments: [] as string[],
  pinned: false,
  publishAt: "",
  expiresAt: "",
};

export function AnnouncementsManager({
  announcements,
  departments,
}: {
  announcements: AnnouncementVM[];
  departments: DepartmentVM[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [editor, setEditor] = React.useState<{ open: boolean; id?: string }>({ open: false });
  const [form, setForm] = React.useState(EMPTY);
  const [deleting, setDeleting] = React.useState<AnnouncementVM | null>(null);
  const [readers, setReaders] = React.useState<
    { who: string; rows: { _id: string; user: { name: string; avatar?: string }; readAt: string }[] } | null
  >(null);

  function openNew() {
    setForm(EMPTY);
    setEditor({ open: true });
  }

  function openEdit(a: AnnouncementVM) {
    setForm({
      title: a.title,
      body: a.body,
      image: a.image ?? "",
      audience: a.audience as "club" | "departments",
      departments: (a.departments ?? []).map((d) => d._id),
      pinned: a.pinned,
      publishAt: a.publishAt ? new Date(a.publishAt).toISOString().slice(0, 16) : "",
      expiresAt: "",
    });
    setEditor({ open: true, id: a._id });
  }

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        setEditor({ open: false });
        setDeleting(null);
        router.refresh();
      } else {
        toast(res.error ?? "Something went wrong.", "error");
      }
    });

  async function showReaders(a: AnnouncementVM) {
    const rows = await getAnnouncementReaders(a._id);
    setReaders({ who: a.title, rows });
  }

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button variant="spark" icon={<Plus className="size-4" />} onClick={openNew}>
          New announcement
        </Button>
      </div>

      {!announcements.length ? (
        <EmptyState
          icon={<Megaphone className="size-6" />}
          title="Nothing posted yet"
          description="Announcements show up on member dashboards, in-app only."
          action={
            <Button variant="spark" icon={<Plus className="size-4" />} onClick={openNew}>
              New announcement
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <Card key={a._id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.pinned && (
                      <Chip color="#FED501" dot>
                        <Pin className="size-3" />
                        Pinned
                      </Chip>
                    )}
                    {a.audience === "club" ? (
                      <Chip color="#203FD7">Club-wide</Chip>
                    ) : (
                      (a.departments ?? []).map((d) => (
                        <Chip key={d._id} color={d.color}>
                          {d.name}
                        </Chip>
                      ))
                    )}
                    {a.departmentName && <Chip>{a.departmentName}</Chip>}
                  </div>
                  <h3 className="mt-2.5 font-display text-lg font-bold">{a.title}</h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                    {a.body}
                  </p>
                  <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                    {formatDate(a.publishAt)} ·{" "}
                    {typeof a.author === "string" ? a.author : a.author?.name ?? "Board"} ·{" "}
                    {relativeTime(a.publishAt)}
                  </p>
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => showReaders(a)}
                    title="Who has read it"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    <Eye className="size-3.5" />
                  </button>
                  <button
                    onClick={() => run(() => togglePin(a._id, !a.pinned))}
                    title={a.pinned ? "Unpin" : "Pin"}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    {a.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                  </button>
                  <button
                    onClick={() => openEdit(a)}
                    title="Edit"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleting(a)}
                    title="Delete"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Editor */}
      <Modal
        open={editor.open}
        onClose={() => setEditor({ open: false })}
        title={editor.id ? "Edit announcement" : "New announcement"}
        description="Posted in-app only — there is no email service."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditor({ open: false })}>
              Cancel
            </Button>
            <Button
              variant="spark"
              loading={pending}
              disabled={!form.title.trim() || !form.body.trim()}
              onClick={() =>
                run(() => saveAnnouncement({ id: editor.id, ...form } as AnnouncementInput))
              }
            >
              {editor.id ? "Save" : "Post"}
            </Button>
          </>
        }
      >
        <Field label="Title" required>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Season 2 kicks off next Saturday"
          />
        </Field>

        <Field label="Message" required>
          <Textarea
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            className="min-h-32"
            placeholder="What members need to know."
          />
        </Field>

        <Field label="Who sees it" required>
          <Select
            value={form.audience}
            onChange={(e) =>
              setForm({ ...form, audience: e.target.value as "club" | "departments" })
            }
          >
            <option value="club">Everyone in the club</option>
            <option value="departments">Specific departments</option>
          </Select>
        </Field>

        {form.audience === "departments" && (
          <Field label="Departments" required>
            <div className="flex flex-wrap gap-2">
              {departments.map((d) => {
                const on = form.departments.includes(d._id);
                return (
                  <button
                    key={d._id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        departments: on
                          ? form.departments.filter((x) => x !== d._id)
                          : [...form.departments, d._id],
                      })
                    }
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm font-medium transition-all active:scale-95",
                      on
                        ? "border-transparent text-white"
                        : "border-[var(--border-strong)] hover:border-ax-blue-300",
                    )}
                    style={on ? { background: d.color } : undefined}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </Field>
        )}

        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Publish at" hint="Leave empty to post now.">
            <Input
              type="datetime-local"
              value={form.publishAt}
              onChange={(e) => setForm({ ...form, publishAt: e.target.value })}
            />
          </Field>
          <Field label="Expires" hint="Optional — hides it after this date.">
            <Input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            />
          </Field>
        </div>

        <Field label="Image URL">
          <Input
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder="https://…"
          />
        </Field>

        <Checkbox
          checked={form.pinned}
          onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
          label="Pin to the top of every dashboard"
        />
      </Modal>

      {/* Read receipts */}
      <Modal
        open={Boolean(readers)}
        onClose={() => setReaders(null)}
        title="Who has read it"
        description={readers?.who}
        size="sm"
      >
        {readers?.rows.length ? (
          <ul className="max-h-96 divide-y divide-[var(--border)] overflow-y-auto">
            {readers.rows.map((r) => (
              <li key={r._id} className="flex items-center gap-3 py-2.5">
                <Avatar name={r.user.name} src={r.user.avatar} size={30} />
                <span className="flex-1 text-sm font-medium">{r.user.name}</span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {relativeTime(r.readAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">
            Nobody has opened it yet.
          </p>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete "${deleting?.title}"?`}
        message="It disappears from every member dashboard. This cannot be undone."
        confirmLabel="Delete"
        danger
        loading={pending}
        onConfirm={() => run(() => deleteAnnouncement(deleting!._id))}
      />
    </>
  );
}
