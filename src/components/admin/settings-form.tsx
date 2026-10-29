"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save, Wrench } from "lucide-react";
import { Button, Card, Checkbox, Field, Input, Textarea } from "@/components/ui";
import { useToast } from "@/components/ui/overlays";
import { DangerNote } from "@/components/admin/shell";
import { saveSettings } from "@/app/actions/content";
import type { SettingsVM } from "@/lib/types";

export function SettingsForm({ settings }: { settings: SettingsVM }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = React.useTransition();
  const [form, setForm] = React.useState({
    clubName: settings.clubName ?? "ActiveX",
    tagline: settings.tagline ?? "",
    about: settings.about ?? "",
    foundedYear: settings.foundedYear ?? 0,
    logoUrl: "",
    stampUrl: "",
    instagram: settings.socials?.instagram ?? "",
    facebook: settings.socials?.facebook ?? "",
    linkedin: settings.socials?.linkedin ?? "",
    maintenanceMode: settings.maintenanceMode ?? false,
  });

  function save() {
    startTransition(async () => {
      const res = await saveSettings({
        clubName: form.clubName,
        tagline: form.tagline,
        about: form.about,
        foundedYear: Number(form.foundedYear) || 0,
        logoUrl: form.logoUrl,
        stampUrl: form.stampUrl,
        socials: {
          instagram: form.instagram,
          facebook: form.facebook,
          linkedin: form.linkedin,
        },
        maintenanceMode: form.maintenanceMode,
      });
      if (res.ok) {
        toast(res.message ?? "Saved.", "success");
        router.refresh();
      } else toast(res.error, "error");
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="font-display font-bold">Club identity</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Shown across the public site and in page titles.
        </p>

        <div className="mt-5">
          <Field label="Club name">
            <Input
              value={form.clubName}
              onChange={(e) => setForm({ ...form, clubName: e.target.value })}
            />
          </Field>
          <Field label="Tagline">
            <Input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="You didn't QUIT. You paused."
            />
          </Field>
          <Field label="Founded">
            <Input
              type="number"
              value={form.foundedYear || ""}
              onChange={(e) => setForm({ ...form, foundedYear: Number(e.target.value) })}
              placeholder="2019"
            />
          </Field>
          <Field label="About the club" hint="Used on the About page.">
            <Textarea
              value={form.about}
              onChange={(e) => setForm({ ...form, about: e.target.value })}
              className="min-h-28"
            />
          </Field>
        </div>
      </Card>

      <div className="space-y-6">
        <Card className="p-5">
          <h2 className="font-display font-bold">Brand assets</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Paste hosted URLs for the real logo files. Until then the site uses the built-in
            placeholder marks.
          </p>
          <div className="mt-5">
            <Field label="Logo URL" hint="The A⚡X monogram — SVG or transparent PNG.">
              <Input
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://…/activex-logo.svg"
              />
            </Field>
            <Field label="Stamp URL" hint="The circular 'You didn't QUIT' seal.">
              <Input
                value={form.stampUrl}
                onChange={(e) => setForm({ ...form, stampUrl: e.target.value })}
                placeholder="https://…/activex-stamp.svg"
              />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display font-bold">Social links</h2>
          <div className="mt-5">
            <Field label="Instagram">
              <Input
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="https://instagram.com/…"
              />
            </Field>
            <Field label="Facebook">
              <Input
                value={form.facebook}
                onChange={(e) => setForm({ ...form, facebook: e.target.value })}
                placeholder="https://facebook.com/…"
              />
            </Field>
            <Field label="LinkedIn">
              <Input
                value={form.linkedin}
                onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                placeholder="https://linkedin.com/company/…"
              />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-display font-bold">
            <Wrench className="size-4" />
            Maintenance
          </h2>
          <DangerNote>
            Maintenance mode hides the public site from visitors. Board members can still sign in.
          </DangerNote>
          <div className="mt-4">
            <Checkbox
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              label="Put the public site into maintenance mode"
            />
          </div>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Button
          variant="spark"
          size="lg"
          loading={pending}
          icon={<Save className="size-4" />}
          onClick={save}
        >
          Save settings
        </Button>
      </div>
    </div>
  );
}
