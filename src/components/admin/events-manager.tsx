"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  Copy,
  Eye,
  EyeOff,
  Images,
  Pencil,
  QrCode,
  Repeat,
  Search,
  Trash2,
  X,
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
  TableWrap,
  Tabs,
  Td,
  Textarea,
  Th,
} from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { deleteEvent, saveEvent, setEventStatus, type EventInput } from "@/app/actions/events";
import { EVENT_TYPES } from "@/lib/constants";
import { cn, formatDate, formatTime } from "@/lib/utils";
import type { EventVM } from "@/lib/types";

const STATUS_COLOR: Record<string, string> = {
  draft: "#6B7490",
  published: "#4C9F70",
  cancelled: "#FF4D6D",
  completed: "#7C5CD6",
};

const EMPTY_FORM = {
  title: "",
  description: "",
  type: "training",
  startsAt: "",
  endsAt: "",
  venue: "",
  mapUrl: "",
  capacity: 0,
  xpValue: 50,
  status: "draft",
  tags: "",
  coverImage: "",
  gallery: [] as string[],
  membersOnly: true,
  volunteerEvent: false,
  countsForStreak: true,
  registrationOpensAt: "",
  registrationClosesAt: "",
  repeatWeeks: 0,
};

export function EventsManager({ events }: { events: EventVM[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [filter, setFilter] = React.useState("upcoming");
  const [q, setQ] = React.useState("");
  const [editor, setEditor] = React.useState<{ open: boolean; id?: string }>({ open: false });
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [deleting, setDeleting] = React.useState<EventVM | null>(null);

  const now = Date.now();
  const counts = {
    upcoming: events.filter((e) => new Date(e.startsAt).getTime() >= now).length,
    past: events.filter((e) => new Date(e.startsAt).getTime() < now).length,
    draft: events.filter((e) => e.status === "draft").length,
    all: events.length,
  };

  const rows = events.filter((e) => {
    const ts = new Date(e.startsAt).getTime();
    if (filter === "upcoming" && ts < now) return false;
    if (filter === "past" && ts >= now) return false;
    if (filter === "draft" && e.status !== "draft") return false;
    if (q && !`${e.title} ${e.venue ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  function openNew() {
    const soon = new Date(Date.now() + 86400000);
    soon.setMinutes(0, 0, 0);
    setForm({ ...EMPTY_FORM, startsAt: toLocalInput(soon) });
    setEditor({ open: true });
  }

  function openEdit(e: EventVM) {
    setForm({
      ...EMPTY_FORM,
      title: e.title,
      description: e.description ?? "",
      type: e.type,
      startsAt: toLocalInput(new Date(e.startsAt)),
      endsAt: e.endsAt ? toLocalInput(new Date(e.endsAt)) : "",
      venue: e.venue ?? "",
      mapUrl: e.mapUrl ?? "",
      capacity: e.capacity ?? 0,
      xpValue: e.xpValue ?? 50,
      status: e.status ?? "draft",
      tags: (e.tags ?? []).join(", "),
      coverImage: e.coverImage ?? "",
      gallery: e.gallery ?? [],
      volunteerEvent: e.volunteerEvent ?? false,
    });
    setEditor({ open: true, id: e._id });
  }

  function duplicate(e: EventVM) {
    openEdit(e);
    setEditor({ open: true });
    setForm((f) => ({ ...f, title: `${e.title} (copy)`, status: "draft" }));
  }

  function save() {
    const payload: EventInput = {
      id: editor.id,
      title: form.title,
      description: form.description,
      type: form.type,
      startsAt: form.startsAt,
      endsAt: form.endsAt || undefined,
      venue: form.venue,
      mapUrl: form.mapUrl,
      capacity: Number(form.capacity) || 0,
      xpValue: Number(form.xpValue) || 0,
      status: form.status,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      coverImage: form.coverImage,
      gallery: form.gallery,
      membersOnly: form.membersOnly,
      volunteerEvent: form.volunteerEvent,
      countsForStreak: form.countsForStreak,
      registrationOpensAt: form.registrationOpensAt || undefined,
      registrationClosesAt: form.registrationClosesAt || undefined,
      repeatWeeks: Number(form.repeatWeeks) || 0,
    };

    startTransition(async () => {
      const res = await saveEvent(payload);
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        setEditor({ open: false });
        router.refresh();
      } else {
        toast(res.error, "error");
      }
    });
  }

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        setDeleting(null);
        router.refresh();
      } else {
        toast(res.error ?? "Something went wrong.", "error");
      }
    });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[
            { key: "upcoming", label: "Upcoming", count: counts.upcoming },
            { key: "past", label: "Past", count: counts.past },
            { key: "draft", label: "Drafts", count: counts.draft },
            { key: "all", label: "All", count: counts.all },
          ]}
          active={filter}
          onChange={setFilter}
        />
        <div className="flex gap-2">
          <div className="relative w-52">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search…"
              className="pl-9"
            />
          </div>
          <Button variant="spark" icon={<CalendarPlus className="size-4" />} onClick={openNew}>
            New event
          </Button>
        </div>
      </div>

      {!rows.length ? (
        <EmptyState
          title="No events here"
          description="Create one so members have something to register for."
          action={
            <Button variant="spark" icon={<CalendarPlus className="size-4" />} onClick={openNew}>
              New event
            </Button>
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full">
            <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
              <tr>
                <Th>Event</Th>
                <Th className="hidden sm:table-cell">Type</Th>
                <Th className="hidden lg:table-cell">Venue</Th>
                <Th className="text-center">Signed up</Th>
                <Th className="hidden md:table-cell">Status</Th>
                <Th className="w-40 text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const meta = EVENT_TYPES.find((t) => t.key === e.type) ?? EVENT_TYPES[0];
                return (
                  <tr
                    key={e._id}
                    className="border-b border-[var(--border)] transition-colors last:border-0 hover:bg-[var(--bg-subtle)]"
                  >
                    <Td>
                      <span className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--bg-subtle)]">
                          <span className="font-display text-sm font-bold leading-none">
                            {new Date(e.startsAt).getDate()}
                          </span>
                          <span className="text-[9px] uppercase text-[var(--text-muted)]">
                            {new Date(e.startsAt).toLocaleDateString("en-GB", { month: "short" })}
                          </span>
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{e.title}</span>
                          <span className="block text-[11px] text-[var(--text-muted)]">
                            {formatDate(e.startsAt)} · {formatTime(e.startsAt)}
                          </span>
                        </span>
                      </span>
                    </Td>
                    <Td className="hidden sm:table-cell">
                      <Chip color={meta.color} dot>
                        {meta.label}
                      </Chip>
                    </Td>
                    <Td className="hidden lg:table-cell text-sm text-[var(--text-muted)]">
                      {e.venue || "—"}
                    </Td>
                    <Td className="text-center text-sm tabular-nums">
                      {e.registeredCount ?? 0}
                      {e.capacity ? `/${e.capacity}` : ""}
                    </Td>
                    <Td className="hidden md:table-cell">
                      <Chip color={STATUS_COLOR[e.status ?? "draft"]} dot>
                        {e.status}
                      </Chip>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/attendance/${e._id}`} title="Check-in">
                          <button className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-ax-blue-50 hover:text-ax-blue dark:hover:bg-ax-ink-700">
                            <QrCode className="size-3.5" />
                          </button>
                        </Link>
                        <button
                          onClick={() =>
                            run(() =>
                              setEventStatus(
                                e._id,
                                e.status === "published" ? "draft" : "published",
                              ),
                            )
                          }
                          title={e.status === "published" ? "Unpublish" : "Publish"}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                        >
                          {e.status === "published" ? (
                            <EyeOff className="size-3.5" />
                          ) : (
                            <Eye className="size-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => duplicate(e)}
                          title="Duplicate"
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                        >
                          <Copy className="size-3.5" />
                        </button>
                        <button
                          onClick={() => openEdit(e)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleting(e)}
                          title="Delete"
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}

      {/* Editor */}
      <Modal
        open={editor.open}
        onClose={() => setEditor({ open: false })}
        title={editor.id ? "Edit event" : "New event"}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditor({ open: false })}>
              Cancel
            </Button>
            <Button
              variant="spark"
              loading={pending}
              disabled={!form.title || !form.startsAt}
              onClick={save}
            >
              {editor.id ? "Save changes" : "Create event"}
            </Button>
          </>
        }
      >
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Title" required className="sm:col-span-2">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Football Training — Week 7"
            />
          </Field>

          <Field label="Type" required>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {EVENT_TYPES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="draft">Draft — hidden</option>
              <option value="published">Published — visible</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>

          <Field label="Starts" required>
            <Input
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
            />
          </Field>
          <Field label="Ends">
            <Input
              type="datetime-local"
              value={form.endsAt}
              onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
            />
          </Field>

          <Field label="Venue">
            <Input
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="MIU Main Field"
            />
          </Field>
          <Field label="Map link" hint="Google Maps URL — optional.">
            <Input
              value={form.mapUrl}
              onChange={(e) => setForm({ ...form, mapUrl: e.target.value })}
              placeholder="https://maps.app.goo.gl/…"
            />
          </Field>

          <Field label="Capacity" hint="0 means unlimited.">
            <Input
              type="number"
              min={0}
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
            />
          </Field>
          <Field label="XP on check-in">
            <Input
              type="number"
              min={0}
              value={form.xpValue}
              onChange={(e) => setForm({ ...form, xpValue: Number(e.target.value) })}
            />
          </Field>

          <Field label="Registration opens">
            <Input
              type="datetime-local"
              value={form.registrationOpensAt}
              onChange={(e) => setForm({ ...form, registrationOpensAt: e.target.value })}
            />
          </Field>
          <Field label="Registration closes">
            <Input
              type="datetime-local"
              value={form.registrationClosesAt}
              onChange={(e) => setForm({ ...form, registrationClosesAt: e.target.value })}
            />
          </Field>

          <Field label="Description" className="sm:col-span-2">
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What happens, what to bring, who it's for."
            />
          </Field>

          <Field
            label="Tags"
            className="sm:col-span-2"
            hint="Comma separated. These drive the recommendations on member dashboards."
          >
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="football, training, beginners"
            />
          </Field>

          <Field label="Cover image URL" className="sm:col-span-2">
            <Input
              value={form.coverImage}
              onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
              placeholder="https://…"
            />
          </Field>

          <div className="sm:col-span-2">
            <GalleryEditor
              gallery={form.gallery}
              onChange={(gallery) => setForm({ ...form, gallery })}
            />
          </div>

          {!editor.id && (
            <Field
              label="Repeat weekly"
              className="sm:col-span-2"
              hint="Creates this event again each week. 7 gives you 8 sessions in total."
            >
              <div className="flex items-center gap-3">
                <Repeat className="size-4 text-[var(--text-muted)]" />
                <Input
                  type="number"
                  min={0}
                  max={30}
                  value={form.repeatWeeks}
                  onChange={(e) => setForm({ ...form, repeatWeeks: Number(e.target.value) })}
                  className="w-24"
                />
                <span className="text-sm text-[var(--text-muted)]">extra weeks</span>
              </div>
            </Field>
          )}

          <div className="space-y-2.5 sm:col-span-2">
            <Checkbox
              checked={form.membersOnly}
              onChange={(e) => setForm({ ...form, membersOnly: e.target.checked })}
              label="Members only"
            />
            <Checkbox
              checked={form.countsForStreak}
              onChange={(e) => setForm({ ...form, countsForStreak: e.target.checked })}
              label="Counts as a qualifying activity for weekly streaks"
            />
            <Checkbox
              checked={form.volunteerEvent}
              onChange={(e) => setForm({ ...form, volunteerEvent: e.target.checked })}
              label="Volunteering event — logs volunteer hours on check-in"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete "${deleting?.title}"?`}
        message="Registrations and attendance for this event are deleted too. This cannot be undone."
        confirmLabel="Delete event"
        danger
        loading={pending}
        onConfirm={() => run(() => deleteEvent(deleting!._id))}
      />
    </>
  );
}

/* ── Gallery ───────────────────────────────────────────────── */

function GalleryEditor({
  gallery,
  onChange,
}: {
  gallery: string[];
  onChange: (next: string[]) => void;
}) {
  const [url, setUrl] = React.useState("");

  return (
    <Field
      label="Event gallery"
      hint="Paste image URLs. These become the public gallery on the event page — there's no separate media library."
    >
      <div className="flex gap-2">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
          onKeyDown={(e) => {
            if (e.key === "Enter" && url.trim()) {
              e.preventDefault();
              onChange([...gallery, url.trim()]);
              setUrl("");
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          icon={<Images className="size-4" />}
          disabled={!url.trim()}
          onClick={() => {
            onChange([...gallery, url.trim()]);
            setUrl("");
          }}
        >
          Add
        </Button>
      </div>

      {Boolean(gallery.length) && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {gallery.map((src, i) => (
            <div key={`${src}-${i}`} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt=""
                className="aspect-square w-full rounded-lg border border-[var(--border)] object-cover"
              />
              <button
                type="button"
                onClick={() => onChange(gallery.filter((_, j) => j !== i))}
                aria-label="Remove image"
                className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Field>
  );
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`;
}
