"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BringToFront,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  SendToBack,
  Settings2,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Button, Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import { ImageUpload, ImageUploadList } from "@/components/ui/image-upload";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { saveIssue, setIssueStatus } from "@/app/actions/magazine";
import { PageView, type BlockPos, type IssueContext } from "@/components/magazine/page-view";
import {
  BLOCK_TYPES,
  MAX_BLOCKS_PER_PAGE,
  MAX_PAGES,
  PAGE_BACKGROUNDS,
  PAGE_TEMPLATES,
  duplicatePage,
  newBlock,
  newId,
  type Block,
  type BlockType,
  type IssueInput,
  type IssueVM,
  type MagazinePage,
} from "@/lib/magazine";
import { ISSUE_TEMPLATES } from "@/lib/magazine-templates";
import { cn } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────
   The issue editor. Pages down the left, the page you're on in the
   middle drawn exactly as readers will see it, and a panel on the
   right for the page's style and whichever block you clicked.

   It saves on its own a couple of seconds after you stop typing,
   and refuses to overwrite a save someone else made in between.
   ────────────────────────────────────────────────────────────── */

type SaveState = "saved" | "dirty" | "saving" | "error" | "conflict";

const AUTOSAVE_MS = 2500;

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function IssueEditor({ issue }: { issue: IssueVM }) {
  const { toast } = useToast();

  const [draft, setDraft] = React.useState<IssueInput>(() => ({
    title: issue.title,
    issueNumber: issue.issueNumber,
    description: issue.description,
    masthead: issue.masthead,
    accent: issue.accent,
    coverImage: issue.coverImage,
    pages: issue.pages,
  }));
  const [status, setStatus] = React.useState(issue.status);
  const [slug, setSlug] = React.useState(issue.slug);
  const [saveState, setSaveState] = React.useState<SaveState>("saved");

  const [pageId, setPageId] = React.useState<string | null>(issue.pages[0]?.id ?? null);
  const [blockId, setBlockId] = React.useState<string | null>(null);
  const [panel, setPanel] = React.useState<"page" | "block">("page");
  const [previewing, setPreviewing] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [addingPage, setAddingPage] = React.useState(false);
  const [deletingPage, setDeletingPage] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);

  const pageIndex = draft.pages.findIndex((p) => p.id === pageId);
  const page = draft.pages[pageIndex] ?? null;
  const block = page?.blocks.find((b) => b.id === blockId) ?? null;

  /* ── Saving ─────────────────────────────────────────────── */

  const latest = React.useRef(draft);
  latest.current = draft;
  const base = React.useRef(issue.updatedAt);
  const version = React.useRef(0);
  const savedVersion = React.useRef(0);
  const saving = React.useRef(false);
  const blocked = React.useRef(false);

  const inFlight = React.useRef<Promise<boolean> | null>(null);

  const save = React.useCallback(async (): Promise<boolean> => {
    if (blocked.current) return false;
    // One save at a time. A caller arriving mid-save waits for it, then saves
    // again if anything changed meanwhile.
    if (inFlight.current) {
      await inFlight.current;
      return version.current === savedVersion.current ? !blocked.current : save();
    }
    const run = saveNow();
    inFlight.current = run;
    try {
      return await run;
    } finally {
      inFlight.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveNow = async (): Promise<boolean> => {
    if (saving.current) return false;
    if (version.current === savedVersion.current) return true;

    saving.current = true;
    const sending = version.current;
    setSaveState("saving");
    const res = await saveIssue(issue._id, latest.current, base.current).catch(() => ({
      ok: false as const,
      error: "Couldn't reach the server. Your changes are still here; we'll try again.",
    }));
    saving.current = false;

    if (res.ok) {
      base.current = res.updatedAt;
      savedVersion.current = sending;
      setSlug(res.slug);
      // Changes made while this was on its way get the next autosave.
      setSaveState(version.current !== sending ? "dirty" : "saved");
      return true;
    }

    if ("conflict" in res && res.conflict) {
      blocked.current = true;
      setSaveState("conflict");
    } else {
      setSaveState("error");
    }
    toast(res.error, "error");
    return false;
  };

  const update = React.useCallback((fn: (d: IssueInput) => IssueInput) => {
    setDraft((d) => fn(d));
    version.current += 1;
    setSaveState((s) => (s === "conflict" ? s : "dirty"));
  }, []);

  /* Autosave a moment after the last change. */
  React.useEffect(() => {
    if (version.current === savedVersion.current) return;
    const t = window.setTimeout(save, AUTOSAVE_MS);
    return () => window.clearTimeout(t);
  }, [draft, save]);

  /* Ctrl/Cmd+S saves now; leaving with unsaved work asks first. */
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (version.current !== savedVersion.current) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [save]);

  /* ── Editing helpers ────────────────────────────────────── */

  const updatePage = (id: string, fn: (p: MagazinePage) => MagazinePage) =>
    update((d) => ({ ...d, pages: d.pages.map((p) => (p.id === id ? fn(p) : p)) }));

  const patchPage = (patch: Partial<MagazinePage>) => page && updatePage(page.id, (p) => ({ ...p, ...patch }));

  const patchBlock = (patch: Partial<Block>) =>
    page &&
    block &&
    updatePage(page.id, (p) => ({
      ...p,
      blocks: p.blocks.map((b) => (b.id === block.id ? ({ ...b, ...patch } as Block) : b)),
    }));

  const placeBlock = (id: string, pos: BlockPos) =>
    page &&
    updatePage(page.id, (p) => ({
      ...p,
      blocks: p.blocks.map((b) => (b.id === id ? ({ ...b, pos } as Block) : b)),
    }));

  /* Arrow keys nudge a placed block; Shift moves it further. */
  React.useEffect(() => {
    if (!block?.pos || previewing) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const step = e.shiftKey ? 5 : 0.5;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d || !block.pos) return;
      e.preventDefault();
      placeBlock(block.id, { ...block.pos, x: block.pos.x + d[0], y: block.pos.y + d[1] });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function addPage(make: () => MagazinePage) {
    if (draft.pages.length >= MAX_PAGES) return toast(`An issue can have up to ${MAX_PAGES} pages.`, "error");
    const fresh = make();
    const at = pageIndex >= 0 ? pageIndex + 1 : draft.pages.length;
    update((d) => ({ ...d, pages: [...d.pages.slice(0, at), fresh, ...d.pages.slice(at)] }));
    setPageId(fresh.id);
    setBlockId(null);
    setPanel("page");
    setAddingPage(false);
  }

  function addBlock(type: BlockType) {
    if (!page) return;
    if (page.blocks.length >= MAX_BLOCKS_PER_PAGE) {
      return toast(`A page can hold up to ${MAX_BLOCKS_PER_PAGE} blocks.`, "error");
    }
    const fresh = newBlock(type);
    const at = block ? page.blocks.findIndex((b) => b.id === block.id) + 1 : page.blocks.length;
    updatePage(page.id, (p) => ({ ...p, blocks: [...p.blocks.slice(0, at), fresh, ...p.blocks.slice(at)] }));
    setBlockId(fresh.id);
    setPanel("block");
  }

  function selectBlock(id: string | null) {
    setBlockId(id);
    setPanel(id ? "block" : "page");
  }

  async function togglePublish() {
    setPublishing(true);
    // Publish exactly what's on screen: save first, and stop if that fails.
    const ok = await save();
    if (!ok || version.current !== savedVersion.current) {
      setPublishing(false);
      if (ok) toast("Still saving your latest changes. Try again in a moment.", "info");
      return;
    }
    const next = status === "published" ? "draft" : "published";
    const res = await setIssueStatus(issue._id, next);
    setPublishing(false);
    if (res.ok) {
      setStatus(next);
      toast(res.message ?? "Done.", "success");
    } else {
      toast(res.error, "error");
    }
  }

  const context: IssueContext = {
    masthead: draft.masthead,
    issueNumber: draft.issueNumber,
    accent: draft.accent,
    date: issue.publishedAt,
  };

  /* ── Layout ─────────────────────────────────────────────── */

  return (
    <div>
      {/* Top bar */}
      <div className="mb-5 flex flex-wrap items-center gap-3 border-b-2 border-[var(--border)] pb-4">
        <Link
          href="/admin/magazine"
          aria-label="All issues"
          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <input
            value={draft.title}
            onChange={(e) => update((d) => ({ ...d, title: e.target.value }))}
            aria-label="Issue title"
            className="w-full bg-transparent font-display text-2xl leading-tight outline-none focus:underline sm:text-3xl"
          />
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Issue {draft.issueNumber} · {draft.pages.length} pages ·{" "}
            <SaveLabel state={saveState} onRetry={save} />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<Settings2 className="size-4" />}
            onClick={() => setSettingsOpen(true)}
          >
            Issue settings
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={previewing ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            onClick={() => setPreviewing((v) => !v)}
          >
            {previewing ? "Back to editing" : "Preview"}
          </Button>
          {status === "published" && (
            <Link href={`/magazine/${slug}`} target="_blank">
              <Button variant="ghost" size="sm" icon={<ExternalLink className="size-4" />}>
                View live
              </Button>
            </Link>
          )}
          <Button
            size="sm"
            variant={status === "published" ? "outline" : "primary"}
            loading={publishing}
            disabled={saveState === "conflict"}
            onClick={togglePublish}
          >
            {status === "published" ? "Unpublish" : "Publish"}
          </Button>
        </div>
      </div>

      {saveState === "conflict" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-2 border-rose-600 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:bg-rose-950 dark:text-rose-100">
          <span>
            Someone else saved this issue while you were editing, so your last changes weren&apos;t
            saved. Reload to get their version, then redo your edits.
          </span>
          <Button size="sm" variant="danger" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      )}

      <div
        className={cn(
          "grid gap-6",
          previewing ? "grid-cols-1" : "lg:grid-cols-[132px_minmax(0,1fr)_340px]",
        )}
      >
        {/* Pages */}
        {!previewing && (
          <aside className="order-2 lg:order-1">
            <p className="ax-label mb-2 text-[11px] text-[var(--text-muted)]">Pages</p>
            <ol className="flex gap-3 overflow-x-auto pb-2 lg:max-h-[75vh] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pr-1">
              {draft.pages.map((p, i) => (
                <li key={p.id} className="w-24 shrink-0 lg:w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setPageId(p.id);
                      selectBlock(null);
                    }}
                    aria-label={`Page ${i + 1}`}
                    aria-current={p.id === pageId ? "true" : undefined}
                    className={cn(
                      "block w-full border-2 transition-colors",
                      p.id === pageId ? "border-ax-blue ring-2 ring-ax-yellow" : "border-[var(--border-soft)] hover:border-[var(--border)]",
                    )}
                  >
                    <div className="pointer-events-none">
                      <PageView page={p} issue={context} mode="thumb" />
                    </div>
                  </button>
                  <span className="mt-1 block text-center text-[11px] tabular-nums text-[var(--text-muted)]">
                    {i + 1}
                  </span>
                </li>
              ))}
              <li className="w-24 shrink-0 lg:w-full">
                <button
                  type="button"
                  onClick={() => setAddingPage(true)}
                  className="flex aspect-[1/1.35] w-full flex-col items-center justify-center gap-1 border-2 border-dashed border-[var(--border-soft)] text-[var(--text-muted)] hover:border-ax-blue hover:text-ax-blue"
                >
                  <Plus className="size-5" />
                  <span className="ax-label text-[10px]">Add page</span>
                </button>
              </li>
            </ol>
          </aside>
        )}

        {/* The page */}
        <section className="order-1 min-w-0 lg:order-2">
          {page ? (
            <>
              {!previewing && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  <span className="ax-label mr-auto text-[11px] text-[var(--text-muted)]">
                    Page {pageIndex + 1} of {draft.pages.length}
                  </span>
                  <IconButton
                    label="Move page earlier"
                    disabled={pageIndex === 0}
                    onClick={() => update((d) => ({ ...d, pages: move(d.pages, pageIndex, pageIndex - 1) }))}
                  >
                    <ArrowUp className="size-4" />
                  </IconButton>
                  <IconButton
                    label="Move page later"
                    disabled={pageIndex === draft.pages.length - 1}
                    onClick={() => update((d) => ({ ...d, pages: move(d.pages, pageIndex, pageIndex + 1) }))}
                  >
                    <ArrowDown className="size-4" />
                  </IconButton>
                  <IconButton label="Duplicate page" onClick={() => addPage(() => duplicatePage(page))}>
                    <Copy className="size-4" />
                  </IconButton>
                  <IconButton label="Delete page" danger onClick={() => setDeletingPage(true)}>
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              )}
              <div className="mx-auto max-w-[600px] shadow-[8px_8px_0_0_var(--edge)]">
                <PageView
                  page={page}
                  issue={context}
                  pageNumber={pageIndex + 1}
                  mode={previewing ? "read" : "edit"}
                  selectedBlockId={blockId}
                  onSelectBlock={selectBlock}
                  onPlaceBlock={placeBlock}
                />
              </div>
              {previewing && (
                <div className="mt-5 flex justify-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pageIndex <= 0}
                    onClick={() => setPageId(draft.pages[pageIndex - 1].id)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    disabled={pageIndex >= draft.pages.length - 1}
                    onClick={() => setPageId(draft.pages[pageIndex + 1].id)}
                  >
                    Next
                  </Button>
                </div>
              )}
              {!previewing && (
                <p className="mt-4 text-center text-xs text-[var(--text-muted)]">
                  Click anything to edit it. Drag it to put it anywhere (hold Alt to skip snapping), and pull the handle on its right edge to resize. Arrow keys nudge.
                </p>
              )}
            </>
          ) : (
            <div className="flex aspect-[1/1.35] max-w-[600px] flex-col items-center justify-center gap-4 border-2 border-dashed border-[var(--border-soft)] mx-auto">
              <p className="text-sm text-[var(--text-muted)]">This issue has no pages.</p>
              <Button icon={<Plus className="size-4" />} onClick={() => setAddingPage(true)}>
                Add a page
              </Button>
            </div>
          )}
        </section>

        {/* Inspector */}
        {!previewing && page && (
          <aside className="order-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto">
            <div className="mb-4 grid grid-cols-2 border-2 border-[var(--border)]">
              {(["page", "block"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPanel(tab)}
                  disabled={tab === "block" && !block}
                  className={cn(
                    "ax-label py-2 text-[11px] transition-colors disabled:opacity-40",
                    panel === tab ? "bg-ax-yellow text-ax-ink" : "text-[var(--text-muted)] hover:text-[var(--text)]",
                  )}
                >
                  {tab === "page" ? "Page style" : block ? blockLabel(block.type) : "Block"}
                </button>
              ))}
            </div>

            {panel === "block" && block ? (
              <BlockPanel
                key={block.id}
                block={block}
                page={page}
                masthead={draft.masthead}
                onChange={patchBlock}
                onMove={(delta) => {
                  const i = page.blocks.findIndex((b) => b.id === block.id);
                  updatePage(page.id, (p) => ({ ...p, blocks: move(p.blocks, i, i + delta) }));
                }}
                onDuplicate={() => {
                  const i = page.blocks.findIndex((b) => b.id === block.id);
                  const copy = { ...block, id: newId() } as Block;
                  updatePage(page.id, (p) => ({
                    ...p,
                    blocks: [...p.blocks.slice(0, i + 1), copy, ...p.blocks.slice(i + 1)],
                  }));
                  setBlockId(copy.id);
                }}
                onDelete={() => {
                  updatePage(page.id, (p) => ({ ...p, blocks: p.blocks.filter((b) => b.id !== block.id) }));
                  selectBlock(null);
                }}
                onLayer={(where) =>
                  updatePage(page.id, (p) => {
                    const rest = p.blocks.filter((b) => b.id !== block.id);
                    return { ...p, blocks: where === "front" ? [...rest, block] : [block, ...rest] };
                  })
                }
                onClose={() => selectBlock(null)}
              />
            ) : (
              <PagePanel page={page} onChange={patchPage} />
            )}

            <div className="mt-6 border-t-2 border-[var(--border)] pt-4">
              <p className="ax-label mb-2 text-[11px] text-[var(--text-muted)]">
                Add to this page{block ? " (after the selected block)" : ""}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {BLOCK_TYPES.map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    title={t.hint}
                    onClick={() => addBlock(t.type)}
                    className="flex items-center gap-1.5 border-2 border-[var(--border-soft)] px-2 py-1.5 text-left text-xs font-semibold hover:border-ax-blue hover:text-ax-blue"
                  >
                    <Plus className="size-3 shrink-0" />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Add page */}
      <Modal
        open={addingPage}
        onClose={() => setAddingPage(false)}
        title="Add a page"
        description="Pick any page from any template. Everything on it can be changed, moved or removed."
        size="xl"
      >
        <div className="space-y-8">
          {[
            { name: "Basic layouts", pages: PAGE_TEMPLATES },
            ...ISSUE_TEMPLATES.map((t) => ({ name: `From ${t.name}`, pages: t.pages })),
          ].map((group) => (
            <section key={group.name}>
              <h3 className="ax-label mb-3 text-[11px] text-[var(--text-muted)]">{group.name}</h3>
              <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {group.pages.map((t) => (
                  <TemplateCard key={t.label} template={t} context={context} onPick={() => addPage(t.make)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </Modal>

      {/* Issue settings */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Issue settings"
        description="The things every page of this issue shares."
        footer={<Button onClick={() => setSettingsOpen(false)}>Done</Button>}
      >
        <div className="grid gap-x-4 sm:grid-cols-[1fr_120px]">
          <Field label="Title" required>
            <Input value={draft.title} onChange={(e) => update((d) => ({ ...d, title: e.target.value }))} />
          </Field>
          <Field label="Issue no." required>
            <Input
              type="number"
              min={0}
              value={draft.issueNumber}
              onChange={(e) =>
                update((d) => ({ ...d, issueNumber: Math.max(0, Math.floor(Number(e.target.value) || 0)) }))
              }
            />
          </Field>
        </div>
        <Field label="Magazine name" hint="Printed by every Masthead block.">
          <Input
            value={draft.masthead}
            maxLength={60}
            onChange={(e) => update((d) => ({ ...d, masthead: e.target.value }))}
          />
        </Field>
        <Field label="Accent colour" hint="Kickers, quote marks, rules and big numbers use it.">
          <ColorInput value={draft.accent} onChange={(accent) => update((d) => ({ ...d, accent }))} />
        </Field>
        <Field label="Short description" hint="Shown under the cover on the magazine shelf.">
          <Textarea
            rows={2}
            maxLength={400}
            value={draft.description}
            onChange={(e) => update((d) => ({ ...d, description: e.target.value }))}
          />
        </Field>
        <Field label="Shelf cover photo" hint="Leave empty to use the first photo in the issue.">
          <ImageUpload
            value={draft.coverImage}
            onChange={(coverImage) => update((d) => ({ ...d, coverImage }))}
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={deletingPage}
        onClose={() => setDeletingPage(false)}
        onConfirm={() => {
          if (!page) return;
          const next = draft.pages[pageIndex + 1] ?? draft.pages[pageIndex - 1] ?? null;
          update((d) => ({ ...d, pages: d.pages.filter((p) => p.id !== page.id) }));
          setPageId(next?.id ?? null);
          selectBlock(null);
          setDeletingPage(false);
        }}
        title={`Delete page ${pageIndex + 1}?`}
        message="Everything on this page goes with it."
        confirmLabel="Delete page"
        danger
      />
    </div>
  );
}

/* ── Bits ──────────────────────────────────────────────────── */

function blockLabel(type: BlockType) {
  return BLOCK_TYPES.find((t) => t.type === type)?.label ?? "Block";
}

function SaveLabel({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === "saving") return <span>Saving…</span>;
  if (state === "dirty") return <span>Unsaved changes</span>;
  if (state === "conflict") return <span className="font-semibold text-rose-600">Not saved: edited elsewhere</span>;
  if (state === "error")
    return (
      <button type="button" onClick={onRetry} className="font-semibold text-rose-600 underline">
        Save failed. Retry
      </button>
    );
  return <span>All changes saved</span>;
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "border-2 border-[var(--border-soft)] p-1.5 text-[var(--text-muted)] transition-colors hover:border-[var(--border)] hover:text-[var(--text)] disabled:opacity-30",
        danger && "hover:border-rose-600 hover:text-rose-600",
      )}
    >
      {children}
    </button>
  );
}

function ColorInput({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [text, setText] = React.useState(value);
  React.useEffect(() => setText(value), [value]);
  return (
    <div className="flex gap-2">
      <input
        type="color"
        value={value || "#ffffff"}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        aria-label="Pick a colour"
        className="h-11 w-14 cursor-pointer border-2 border-[var(--border)] bg-transparent p-1"
      />
      <Input
        value={text}
        maxLength={7}
        onChange={(e) => {
          setText(e.target.value);
          if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value.toUpperCase());
        }}
        placeholder="#203FD7"
      />
    </div>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex border-2 border-[var(--border)]">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={cn(
            "ax-label flex-1 px-2 py-2 text-[10px] transition-colors",
            o.value === value ? "bg-ax-yellow text-ax-ink" : "text-[var(--text-muted)] hover:text-[var(--text)]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function TemplateCard({
  template,
  context,
  onPick,
}: {
  template: { label: string; hint?: string; make: () => MagazinePage };
  context: IssueContext;
  onPick: () => void;
}) {
  const preview = React.useMemo(() => template.make(), [template]);
  return (
    <button type="button" onClick={onPick} className="group text-left">
      <div className="pointer-events-none border-2 border-[var(--border-soft)] transition-colors group-hover:border-ax-blue">
        <PageView page={preview} issue={context} mode="thumb" />
      </div>
      <p className="mt-2 font-display text-sm leading-tight">{template.label}</p>
      {template.hint && <p className="text-xs text-[var(--text-muted)]">{template.hint}</p>}
    </button>
  );
}

/* ── Page panel ────────────────────────────────────────────── */

function PagePanel({ page, onChange }: { page: MagazinePage; onChange: (p: Partial<MagazinePage>) => void }) {
  return (
    <div>
      <Field label="Background" optional={false}>
        <div className="grid grid-cols-6 gap-1.5">
          {PAGE_BACKGROUNDS.map((b) => (
            <button
              key={b.key}
              type="button"
              title={b.label}
              aria-label={b.label}
              aria-pressed={page.background === b.key}
              onClick={() => onChange({ background: b.key })}
              className={cn(
                "aspect-square border-2",
                page.background === b.key ? "border-ax-blue ring-2 ring-ax-yellow" : "border-[var(--border-soft)]",
              )}
              style={{
                background:
                  b.key === "custom"
                    ? "conic-gradient(#e11d48,#f59e0b,#22c55e,#0ea5e9,#8b5cf6,#e11d48)"
                    : b.bg,
              }}
            />
          ))}
        </div>
      </Field>

      {page.background === "custom" && (
        <>
          <Field label="Background colour">
            <ColorInput value={page.customBg} onChange={(customBg) => onChange({ customBg })} />
          </Field>
          <Field label="Text colour" hint="Leave empty to pick navy or white automatically.">
            <ColorInput value={page.customInk} onChange={(customInk) => onChange({ customInk })} />
          </Field>
        </>
      )}

      <Field label="Background photo" hint="Fills the whole page behind the text.">
        <ImageUpload value={page.bgImage} onChange={(bgImage) => onChange({ bgImage })} />
      </Field>
      {page.bgImage && (
        <Field label={`Darken photo: ${page.bgDim}%`} hint="Raise it until the text reads easily." optional={false}>
          <input
            type="range"
            min={0}
            max={90}
            step={5}
            value={page.bgDim}
            onChange={(e) => onChange({ bgDim: Number(e.target.value) })}
            aria-label="Darken photo"
            className="w-full accent-ax-blue"
          />
        </Field>
      )}

      <Field label="Columns" hint="Blocks set to ‘one column’ sit side by side." optional={false}>
        <Segmented
          value={page.columns}
          options={[
            { value: 1, label: "One" },
            { value: 2, label: "Two" },
            { value: 3, label: "Three" },
          ]}
          onChange={(columns) => onChange({ columns })}
        />
      </Field>

      <Field label="Content sits at the" optional={false}>
        <Segmented
          value={page.valign}
          options={[
            { value: "top", label: "Top" },
            { value: "center", label: "Middle" },
            { value: "bottom", label: "Bottom" },
          ]}
          onChange={(valign) => onChange({ valign })}
        />
      </Field>
    </div>
  );
}

/* ── Block panel ───────────────────────────────────────────── */

function BlockPanel({
  block,
  page,
  masthead,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  onLayer,
  onClose,
}: {
  block: Block;
  page: MagazinePage;
  masthead: string;
  onChange: (patch: Partial<Block>) => void;
  onMove: (delta: 1 | -1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onLayer: (where: "front" | "back") => void;
  onClose: () => void;
}) {
  const index = page.blocks.findIndex((b) => b.id === block.id);
  // Narrowed patch helper, so each form below only sets its own fields.
  const set = <B extends Block>(patch: Partial<B>) => onChange(patch as Partial<Block>);

  return (
    <div>
      <div className="mb-4 flex items-center gap-1.5">
        <IconButton label="Move up" disabled={index === 0} onClick={() => onMove(-1)}>
          <ArrowUp className="size-4" />
        </IconButton>
        <IconButton label="Move down" disabled={index === page.blocks.length - 1} onClick={() => onMove(1)}>
          <ArrowDown className="size-4" />
        </IconButton>
        <IconButton label="Duplicate" onClick={onDuplicate}>
          <Copy className="size-4" />
        </IconButton>
        <IconButton label="Delete block" danger onClick={onDelete}>
          <Trash2 className="size-4" />
        </IconButton>
        <span className="flex-1" />
        <IconButton label="Done with this block" onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>

      {block.type === "masthead" && (
        <>
          <Field label="Name" hint={`Empty uses the issue's: “${masthead}”.`}>
            <Input value={block.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} />
          </Field>
          <Field label="Tagline">
            <Input value={block.tagline} maxLength={160} onChange={(e) => set({ tagline: e.target.value })} />
          </Field>
        </>
      )}

      {block.type === "kicker" && (
        <Field label="Label">
          <Input value={block.text} maxLength={80} onChange={(e) => set({ text: e.target.value })} />
        </Field>
      )}

      {block.type === "heading" && (
        <>
          <Field label="Headline">
            <Textarea rows={3} value={block.text} maxLength={240} onChange={(e) => set({ text: e.target.value })} />
          </Field>
          <Field label="Size" optional={false}>
            <Segmented
              value={block.size}
              options={[
                { value: "sm", label: "S" },
                { value: "md", label: "M" },
                { value: "lg", label: "L" },
                { value: "xl", label: "XL" },
              ]}
              onChange={(size) => set({ size })}
            />
          </Field>
          <FontField value={block.font} onChange={(font) => set({ font })} />
        </>
      )}

      {block.type === "text" && (
        <>
          <Field label="Text" hint="Leave an empty line between paragraphs.">
            <Textarea rows={10} value={block.body} onChange={(e) => set({ body: e.target.value })} />
          </Field>
          <FontField value={block.font} onChange={(font) => set({ font })} />
          <Field label="Flow into columns" optional={false}>
            <Segmented
              value={block.columns}
              options={[
                { value: 1, label: "One" },
                { value: 2, label: "Two" },
                { value: 3, label: "Three" },
              ]}
              onChange={(columns) => set({ columns })}
            />
          </Field>
          <Checkbox
            className="mb-5"
            label="Drop cap on the first letter"
            checked={block.dropCap}
            onChange={(e) => set({ dropCap: e.target.checked })}
          />
        </>
      )}

      {block.type === "image" && (
        <>
          <Field label="Photo" hint="Big photos are compressed automatically.">
            <ImageUpload value={block.src} onChange={(src) => set({ src })} />
          </Field>
          <Field label="Shape" optional={false}>
            <Segmented
              value={block.shape}
              options={[
                { value: "wide", label: "Wide" },
                { value: "square", label: "Square" },
                { value: "tall", label: "Tall" },
                { value: "natural", label: "As is" },
              ]}
              onChange={(shape) => set({ shape })}
            />
          </Field>
          <Field label="Caption">
            <Input value={block.caption} maxLength={300} onChange={(e) => set({ caption: e.target.value })} />
          </Field>
          <Field label="Describe the photo" hint="Read aloud to people using screen readers.">
            <Input value={block.alt} maxLength={200} onChange={(e) => set({ alt: e.target.value })} />
          </Field>
        </>
      )}

      {block.type === "gallery" && (
        <>
          <Field label="Photos" hint="Up to 12. They're compressed before upload.">
            <ImageUploadList
              value={block.images}
              onChange={(images) => set({ images: images.slice(0, 12) })}
            />
          </Field>
          <Field label="Caption">
            <Input value={block.caption} maxLength={300} onChange={(e) => set({ caption: e.target.value })} />
          </Field>
        </>
      )}

      {block.type === "quote" && (
        <>
          <Field label="Quote">
            <Textarea rows={4} value={block.text} maxLength={600} onChange={(e) => set({ text: e.target.value })} />
          </Field>
          <Field label="Who said it">
            <Input value={block.by} maxLength={120} onChange={(e) => set({ by: e.target.value })} />
          </Field>
        </>
      )}

      {block.type === "qa" && (
        <div className="mb-5 space-y-4">
          {block.items.map((item, i) => (
            <div key={i} className="border-2 border-[var(--border-soft)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="ax-label text-[11px] text-[var(--text-muted)]">Question {i + 1}</span>
                <button
                  type="button"
                  aria-label={`Remove question ${i + 1}`}
                  onClick={() => set({ items: block.items.filter((_, j) => j !== i) })}
                  className="text-[var(--text-muted)] hover:text-rose-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <Input
                value={item.q}
                aria-label={`Question ${i + 1}`}
                placeholder="Question"
                maxLength={400}
                onChange={(e) =>
                  set({ items: block.items.map((it, j) => (j === i ? { ...it, q: e.target.value } : it)) })
                }
              />
              <Textarea
                className="mt-2"
                rows={3}
                aria-label={`Answer ${i + 1}`}
                placeholder="Answer"
                maxLength={2000}
                value={item.a}
                onChange={(e) =>
                  set({ items: block.items.map((it, j) => (j === i ? { ...it, a: e.target.value } : it)) })
                }
              />
            </div>
          ))}
          {block.items.length < 20 && (
            <Button
              size="sm"
              variant="outline"
              icon={<Plus className="size-3.5" />}
              onClick={() => set({ items: [...block.items, { q: "", a: "" }] })}
            >
              Add question
            </Button>
          )}
        </div>
      )}

      {block.type === "stat" && (
        <>
          <Field label="Number">
            <Input value={block.value} maxLength={24} onChange={(e) => set({ value: e.target.value })} />
          </Field>
          <Field label="What it means">
            <Input value={block.label} maxLength={120} onChange={(e) => set({ label: e.target.value })} />
          </Field>
        </>
      )}

      {block.type === "spacer" && (
        <Field label="Height" optional={false}>
          <Segmented
            value={block.size}
            options={[
              { value: "sm", label: "Small" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Large" },
            ]}
            onChange={(size) => set({ size })}
          />
        </Field>
      )}

      {block.type === "divider" && (
        <p className="mb-5 text-sm text-[var(--text-muted)]">A rule across the page. Nothing to set.</p>
      )}

      {/* Placement: every block has these. */}
      <div className="border-t-2 border-[var(--border-soft)] pt-4">
        {block.pos ? (
          <div className="mb-5">
            <p className="ax-label mb-2 text-[11px]">Placed freely</p>
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" variant="outline" icon={<BringToFront className="size-3.5" />} onClick={() => onLayer("front")}>
                Front
              </Button>
              <Button size="sm" variant="outline" icon={<SendToBack className="size-3.5" />} onClick={() => onLayer("back")}>
                Back
              </Button>
              <Button size="sm" variant="ghost" icon={<Undo2 className="size-3.5" />} onClick={() => onChange({ pos: null })}>
                Back in the flow
              </Button>
            </div>
          </div>
        ) : (
          <p className="mb-5 text-xs text-[var(--text-muted)]">
            Stacked with the rest of the page. Drag it on the page to place it anywhere.
          </p>
        )}
        <Field label={`Tilt: ${block.rotate}°`} optional={false}>
          <input
            type="range"
            min={-45}
            max={45}
            step={1}
            value={block.rotate}
            onChange={(e) => onChange({ rotate: Number(e.target.value) })}
            onDoubleClick={() => onChange({ rotate: 0 })}
            className="w-full accent-ax-blue"
            aria-label="Tilt"
          />
        </Field>
        {!block.pos && page.columns > 1 && (
          <Field label="Width" optional={false}>
            <Segmented
              value={block.span}
              options={[
                { value: "full", label: "Whole page" },
                { value: "column", label: "One column" },
              ]}
              onChange={(span) => onChange({ span })}
            />
          </Field>
        )}
        <Field label="Align" optional={false}>
          <Segmented
            value={block.align}
            options={[
              { value: "left", label: "Left" },
              { value: "center", label: "Centre" },
              { value: "right", label: "Right" },
            ]}
            onChange={(align) => onChange({ align })}
          />
        </Field>
      </div>
    </div>
  );
}

function FontField({
  value,
  onChange,
}: {
  value: "display" | "serif" | "sans";
  onChange: (v: "display" | "serif" | "sans") => void;
}) {
  return (
    <Field label="Font" optional={false}>
      <Select value={value} onChange={(e) => onChange(e.target.value as "display" | "serif" | "sans")}>
        <option value="display">Display: bold capitals</option>
        <option value="serif">Serif: classic magazine</option>
        <option value="sans">Sans: clean and modern</option>
      </Select>
    </Field>
  );
}
