import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, Mail } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SponsorCard } from "@/components/cards";
import { Button, Card, Divider } from "@/components/ui";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { getSponsors } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { SPONSOR_TIERS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Sponsors & Partners",
  description: "The partners who keep ActiveX on the field.",
};

export const dynamic = "force-dynamic";

export default async function SponsorsPage() {
  const [sponsors, session] = await Promise.all([getSponsors(), getSession()]);

  const byTier = SPONSOR_TIERS.map((tier) => ({
    tier,
    items: sponsors.filter((s) => s.tier === tier.key),
  })).filter((g) => g.items.length);

  const gridFor = (weight: number) =>
    weight >= 4
      ? "grid-cols-1 sm:grid-cols-2"
      : weight === 3
        ? "grid-cols-2 lg:grid-cols-3"
        : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow="Partners"
        title="Sponsors & partners"
        description="Local businesses and campus partners backing ActiveX. Members get exclusive offer codes from every partner below."
      />

      <div className="space-y-14">
        {byTier.map(({ tier, items }) => (
          <Reveal key={tier.key}>
            <Divider label={tier.label} className="mb-7" />
            <div className={`grid gap-5 ${gridFor(tier.weight)}`}>
              {items.map((s) => (
                <SponsorCard key={s._id} sponsor={s} signedIn={Boolean(session)} />
              ))}
            </div>
          </Reveal>
        ))}
      </div>

      {!session && (
        <Reveal className="mt-14">
          <Card className="p-6 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              Partner offer codes are visible to ActiveX members.{" "}
              <Link href="/login" className="font-medium text-ax-blue hover:underline">
                Log in
              </Link>{" "}
              to see them.
            </p>
          </Card>
        </Reveal>
      )}

      <Reveal className="mt-16">
        <Card className="relative overflow-hidden p-10 text-center sm:p-14">
          <div
            className="absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, rgba(32,63,215,0.16), transparent 60%)",
            }}
          />
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-ax-blue-50 text-ax-blue dark:bg-ax-ink-700">
            <Handshake className="size-6" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-extrabold sm:text-3xl">
            Partner with ActiveX
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[var(--text-muted)]">
            Reach hundreds of active MIU students through our events, kits, tournaments and
            social channels. We report impressions and redemptions back to every partner.
          </p>
          <div className="mt-7">
            <Button variant="spark" size="lg" icon={<Mail className="size-4" />}>
              Request the media kit
            </Button>
          </div>
        </Card>
      </Reveal>
    </div>
  );
}
