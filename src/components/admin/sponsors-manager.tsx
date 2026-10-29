"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, Handshake, MousePointerClick, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  EmptyState,
  Field,
  Input,
  Select,
  Stat,
  Textarea,
} from "@/components/ui";
import { ConfirmDialog, Modal, useToast } from "@/components/ui/overlays";
import { deleteSponsor, saveSponsor, type SponsorInput } from "@/app/actions/content";
import { SPONSOR_TIERS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

interface SponsorRow extends SponsorInput {
  _id: string;
  slug: string;
  impressions?: number;
  clicks?: number;
}

const EMPTY: SponsorInput = {
  name: "",
  tier: "community",
  url: "",
  logo: "",
  description: "",
  contactName: "",
  contactPhone: "",
  offerCode: "",
  offerDescription: "",
  membersOnlyOffer: true,
  active: true,
};

export function SponsorsManager({ sponsors }: { sponsors: SponsorRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [editor, setEditor] = React.useState<{ open: boolean; id?: string }>({ open: false });
  const [form, setForm] = React.useState<SponsorInput>(EMPTY);
  const [deleting, setDeleting] = React.useState<SponsorRow | null>(null);

  const totals = sponsors.reduce(
    (acc, s) => ({
      impressions: acc.impressions + (s.impressions ?? 0),
      clicks: acc.clicks + (s.clicks ?? 0),
    }),
    { impressions: 0, clicks: 0 },
  );

  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast(res.message ?? "Done.", "success");
        setEditor({ open: false });
        setDeleting(null);
        router.refresh();
      } else toast(res.error ?? "Something went wrong.", "error");
    });

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Partners" value={sponsors.length} icon={<Handshake className="size-4" />} accent="#203FD7" />
        <Stat
          label="Impressions"
          value={totals.impressions}
          sub="Logo views on the site"
          icon={<Eye className="size-4" />}
          accent="#7C5CD6"
        />
        <Stat
          label="Clicks"
          value={totals.clicks}
          sub={totals.impressions ? `${Math.round((totals.clicks / totals.impressions) * 100)}% click-through` : undefined}
          icon={<MousePointerClick className="size-4" />}
          accent="#4C9F70"
        />
      </div>

      <div className="mb-5 flex justify-end">
        <Button
          variant="spark"
          icon={<Plus className="size-4" />}
          onClick={() => {
            setForm(EMPTY);
            setEditor({ open: true });
          }}
        >
          Add sponsor
        </Button>
      </div>

      {!sponsors.length ? (
        <EmptyState
          icon={<Handshake className="size-6" />}
          title="No partners yet"
          description="Add your sponsors so they appear on the public page with their offer codes."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sponsors.map((s) => {
            const tier = SPONSOR_TIERS.find((t) => t.key === s.tier) ?? SPONSOR_TIERS[3];
            return (
              <Card key={s._id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <Chip color={tier.weight >= 3 ? "#FED501" : "#203FD7"}>{tier.label}</Chip>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setForm({ ...EMPTY, ...s });
                        setEditor({ open: true, id: s._id });
                      }}
                      title="Edit"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleting(s)}
                      title="Remove"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold">{s.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  {s.description || "No description."}
                </p>

                {s.offerCode && (
                  <p className="mt-3 rounded-xl border border-dashed border-ax-yellow-600/40 bg-ax-yellow-50 p-2.5 text-center text-xs dark:bg-ax-ink-700">
                    <span className="font-display font-bold tracking-wider">{s.offerCode}</span>
                    {s.membersOnlyOffer && (
                      <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                        Members only
                      </span>
                    )}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                  <span>{s.impressions ?? 0} views</span>
                  <span>{s.clicks ?? 0} clicks</span>
                  {!s.active && <Chip color="#FF4D6D">Inactive</Chip>}
                </div>

                {s.contractEnd && (
                  <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                    Contract ends {formatDate(s.contractEnd)}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={editor.open}
        onClose={() => setEditor({ open: false })}
        title={editor.id ? `Edit ${form.name}` : "Add a sponsor"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditor({ open: false })}>
              Cancel
            </Button>
            <Button
              variant="spark"
              loading={pending}
              disabled={!form.name.trim()}
              onClick={() => run(() => saveSponsor({ ...form, id: editor.id }))}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-x-5 sm:grid-cols-2">
          <Field label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Tier" required>
            <Select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {SPONSOR_TIERS.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Website">
            <Input
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://"
            />
          </Field>
          <Field label="Logo URL">
            <Input
              value={form.logo}
              onChange={(e) => setForm({ ...form, logo: e.target.value })}
              placeholder="https://"
            />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>

          <Field label="Contact name">
            <Input
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
            />
          </Field>
          <Field label="Contact phone">
            <Input
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            />
          </Field>

          <Field label="Contract start">
            <Input
              type="date"
              value={form.contractStart ?? ""}
              onChange={(e) => setForm({ ...form, contractStart: e.target.value })}
            />
          </Field>
          <Field label="Contract end">
            <Input
              type="date"
              value={form.contractEnd ?? ""}
              onChange={(e) => setForm({ ...form, contractEnd: e.target.value })}
            />
          </Field>

          <Field label="Offer code" hint="What members type to redeem.">
            <Input
              value={form.offerCode}
              onChange={(e) => setForm({ ...form, offerCode: e.target.value })}
              placeholder="ACTIVEX20"
            />
          </Field>
          <Field label="Offer description">
            <Input
              value={form.offerDescription}
              onChange={(e) => setForm({ ...form, offerDescription: e.target.value })}
              placeholder="20% off all team kit"
            />
          </Field>

          <div className="space-y-2.5 sm:col-span-2">
            <Checkbox
              checked={form.membersOnlyOffer ?? true}
              onChange={(e) => setForm({ ...form, membersOnlyOffer: e.target.checked })}
              label="Offer code is hidden from logged-out visitors"
            />
            <Checkbox
              checked={form.active ?? true}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              label="Show on the public sponsors page"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        message="They disappear from the public sponsors page. Their click and view history goes too."
        confirmLabel="Remove"
        danger
        loading={pending}
        onConfirm={() => run(() => deleteSponsor(deleting!._id))}
      />
    </>
  );
}
