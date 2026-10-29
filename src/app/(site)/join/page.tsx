import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApplicationForm } from "@/components/application-form";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { getDepartments, getSettings } from "@/lib/queries";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Join ActiveX",
  description: "Apply to join the ActiveX sports club at MIU.",
};

export const dynamic = "force-dynamic";

export default async function JoinPage() {
  const [session, departments, settings] = await Promise.all([
    getSession(),
    getDepartments(),
    getSettings(),
  ]);

  if (session?.status === "active") redirect("/dashboard");

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow={settings.currentCycle || "Recruitment"}
        title="Join ActiveX"
        description="Five short steps. Your answers save as you go, so you can finish later."
      />

      <Reveal>
        <ApplicationForm departments={departments} open={settings.applicationsOpen} />
      </Reveal>

      <Reveal delay={0.1} className="mt-10">
        <Card className="p-6">
          <h3 className="font-display font-bold">Good to know</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
            <li>
              • You set your password during the application. It only starts working once the
              board accepts you.
            </li>
            <li>
              • You don&apos;t need any sports background. Plenty of members join to start
              something new.
            </li>
            <li>
              • Departments all do the same kind of work on the platform — pick where your skills
              fit, not where you think it&apos;s easier.
            </li>
            <li>• The board reviews every application and interviews before deciding.</li>
          </ul>
        </Card>
      </Reveal>
    </div>
  );
}
