import type { Metadata } from "next";
import { AdminHeader, DemoBanner } from "@/components/admin/shell";
import { SettingsForm } from "@/components/admin/settings-form";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { hasDB } from "@/lib/db";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const settings = await getSettings();

  return (
    <>
      <AdminHeader
        index="14"
        kicker="Club business"
        title="Settings"
        description="Club identity, brand assets and site controls. President only."
      />
      <DemoBanner hasDb={hasDB()} />
      <SettingsForm settings={settings} />
    </>
  );
}
