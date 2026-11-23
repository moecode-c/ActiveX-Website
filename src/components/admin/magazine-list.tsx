"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Card, Chip, EmptyState, Field, Input } from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { createIssue, deleteIssue, setIssueStatus } from "@/app/actions/magazine";
import { readableInk, starterPages, type IssueSummaryVM } from "@/lib/magazine";
import { ISSUE_TEMPLATES } from "@/lib/magazine-templates";
import { PageView } from "@/components/magazine/page-view";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/utils";

export function MagazineList({ issues }: { issues: IssueSummaryVM[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [creating, setCreating] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [template, setTemplate] = React.useState<string>(ISSUE_TEMPLATES[0].key);
  const [deleting, setDeleting] = React.useState<IssueSummaryVM | null>(null);

  function create() {
    startTransition(async () => {
      const res = await createIssue(title, template === "blank" ? undefined : template);
      if (res.ok) {
        router.push(`/admin/magazine/${res.id}`);
      } else {
        toast(res.error, "error");
      }
    });
  }

  function run(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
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
  }

  return (
    <>
      <div className="mb-6 flex justify-end">
        <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
          New issue
        </Button>
      </div>

      {issues.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {issues.map((issue) => (
            <Card key={issue._id} className="flex flex-col">
              <Link
                href={`/admin/magazine/${issue._id}`}
                className="relative block aspect-[16/9] overflow-hidden border-b-2 border-[var(--border)] bg-ax-ink text-white"
              >
                {issue.coverImage && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={issue.coverImage}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover opacity-70"
                  />
                )}
                <div className="relative flex h-full flex-col justify-between p-4">
                  <span className="font-display text-2xl uppercase leading-none">{issue.masthead}</span>
                  <span
                    className="ax-label self-start px-1.5 py-0.5 text-[10px]"
                    style={{ background: issue.accent, color: readableInk(issue.accent) }}
                  >
                    Issue {issue.issueNumber}
                  </span>
                </div>
              </Link>

              <div className="flex-1 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg leading-tight">{issue.title}</h3>
                  <Chip color={issue.status === "published" ? "#4C9F70" : "#6B7490"} dot>
                    {issue.status === "published" ? "Live" : "Draft"}
                  </Chip>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                  {issue.pageCount} pages · edited{" "}
                  {/* "2 minutes ago" is worked out on the server and again in the
                      browser a moment later; across a minute boundary the two
                      differ, which React would report as a hydration error. */}
                  <time dateTime={issue.updatedAt} suppressHydrationWarning>
                    {relativeTime(issue.updatedAt)}
                  </time>
                  {issue.author?.name ? ` · started by ${issue.author.name}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t-2 border-[var(--border)] px-4 py-3">
                <Link href={`/admin/magazine/${issue._id}`}>
                  <Button size="sm" icon={<Pencil className="size-3.5" />}>
                    Edit
                  </Button>
                </Link>
                {issue.status === "published" ? (
                  <>
                    <Link href={`/magazine/${issue.slug}`} target="_blank">
                      <Button size="sm" variant="ghost" icon={<ExternalLink className="size-3.5" />}>
                        View
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      onClick={() => run(() => setIssueStatus(issue._id, "draft"))}
                    >
                      Unpublish
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => run(() => setIssueStatus(issue._id, "published"))}
                  >
                    Publish
                  </Button>
                )}
                <button
                  type="button"
                  aria-label={`Delete ${issue.title}`}
                  onClick={() => setDeleting(issue)}
                  className="ml-auto p-1.5 text-[var(--text-muted)] hover:text-rose-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title="No issues yet"
          description="Start the first one. It opens with a cover, a contents page and a feature to fill in, and you can change everything."
          action={
            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              New issue
            </Button>
          }
        />
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New issue"
        description="Pick a ready-made magazine to start from. Every page in it can be changed. It stays a draft until you publish."
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button onClick={create} loading={pending}>
              Create and edit
            </Button>
          </>
        }
      >
        <TemplatePicker value={template} onChange={setTemplate} />
        <Field label="Title" hint="You can change it later." className="mt-6">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="The comeback issue"
            onKeyDown={(e) => e.key === "Enter" && create()}
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && run(() => deleteIssue(deleting._id))}
        title="Delete this issue?"
        message={`"${deleting?.title}" and all its pages will be gone for good. Photos stay in storage.`}
        confirmLabel="Delete issue"
        danger
        loading={pending}
      />
    </>
  );
}

/* ── Picking a starting point ──────────────────────────────── */

const BLANK = {
  key: "blank",
  name: "Simple",
  description: "Just a cover, a contents page and one feature. Build the rest yourself.",
  accent: "#FED501",
};

function TemplatePicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  /* Built once: the thumbnails are drawings of the real pages, photos as boxes. */
  const options = React.useMemo(
    () => [
      ...ISSUE_TEMPLATES.map((t) => ({
        key: t.key,
        name: t.name,
        description: t.description,
        accent: t.accent,
        count: t.pages.length,
        preview: t.pages.slice(0, 3).map((p) => p.make()),
      })),
      { ...BLANK, count: 3, preview: starterPages() },
    ],
    [],
  );

  return (
    <div role="radiogroup" aria-label="Start from" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {options.map((t) => (
        <button
          key={t.key}
          type="button"
          role="radio"
          aria-checked={value === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            "border-2 p-3 text-left transition-colors",
            value === t.key
              ? "border-ax-blue bg-[var(--bg-subtle)] ring-2 ring-ax-yellow"
              : "border-[var(--border-soft)] hover:border-[var(--border)]",
          )}
        >
          <div className="pointer-events-none grid grid-cols-3 gap-1.5">
            {t.preview.map((page) => (
              <div key={page.id} className="border border-black/20">
                <PageView
                  page={page}
                  issue={{ masthead: "ActiveX Magazine", issueNumber: 1, accent: t.accent }}
                  mode="thumb"
                />
              </div>
            ))}
          </div>
          <p className="mt-3 font-display text-base">{t.name}</p>
          <p className="mt-0.5 text-xs leading-snug text-[var(--text-muted)]">
            {t.count} pages · {t.description}
          </p>
        </button>
      ))}
    </div>
  );
}
