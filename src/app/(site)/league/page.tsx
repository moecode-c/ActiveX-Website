import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, Chip, EmptyState } from "@/components/ui";
import { Stagger, StaggerItem } from "@/components/motion";
import { getTournaments } from "@/lib/queries";
import { TOURNAMENT_FORMATS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tournaments & Leagues",
  description: "Brackets, fixtures, standings and top scorers from every ActiveX competition.",
};

export const dynamic = "force-dynamic";

const STATUS_COLOR: Record<string, string> = {
  setup: "#6B7490",
  registration: "#FED501",
  running: "#4C9F70",
  finished: "#7C5CD6",
};

const STATUS_LABEL: Record<string, string> = {
  setup: "Setting up",
  registration: "Registration open",
  running: "In progress",
  finished: "Finished",
};

export default async function LeaguePage() {
  const tournaments = await getTournaments();
  const featured = tournaments[0];
  const rest = tournaments.slice(1);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow="Compete"
        title="Tournaments & leagues"
        description="Every ActiveX competition, with live tables, brackets, fixtures and scorers."
      />

      {!tournaments.length ? (
        <EmptyState
          icon={<Trophy className="size-6" />}
          title="No tournaments yet"
          description="The next competition will show up here as soon as it's published."
        />
      ) : (
        <div className="space-y-10">
          {featured && (
            <Link href={`/league/${featured.slug}`} className="group block">
              <Card className="relative overflow-hidden">
                <div
                  className="absolute inset-0"
                  style={{ background: "linear-gradient(120deg, #203FD7 0%, #162B93 100%)" }}
                />
                <div className="ax-grid-bg absolute inset-0 opacity-10" />
                <div className="relative grid gap-8 p-8 text-white sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <Chip className="border-white/25 bg-white/15 text-white">
                        <Trophy className="size-3" />
                        Featured
                      </Chip>
                      <Chip className="border-white/25 bg-white/15 text-white">
                        {featured.sport}
                      </Chip>
                    </div>
                    <h2 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
                      {featured.name}
                    </h2>
                    <p className="mt-3 max-w-lg text-white/80">{featured.description}</p>
                    <span className="mt-7 inline-flex items-center gap-2 font-medium text-ax-yellow">
                      View competition
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[
                      {
                        label: "Format",
                        value:
                          TOURNAMENT_FORMATS.find((f) => f.key === featured.format)?.label.split(
                            " ",
                          )[0] ?? featured.format,
                      },
                      { label: "Teams", value: featured.maxTeams },
                      { label: "Squad", value: `${featured.teamSize}v${featured.teamSize}` },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur"
                      >
                        <p className="font-display text-lg font-extrabold">{s.value}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-wider text-white/65">
                          {s.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </Link>
          )}

          {Boolean(rest.length) && (
            <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((t) => (
                <StaggerItem key={t._id}>
                  <Link href={`/league/${t.slug}`} className="group block h-full">
                    <Card interactive className="flex h-full flex-col p-6">
                      <div className="flex items-start justify-between gap-3">
                        <Chip color={STATUS_COLOR[t.status] ?? "#6B7490"} dot>
                          {STATUS_LABEL[t.status] ?? t.status}
                        </Chip>
                        <Chip>{t.sport}</Chip>
                      </div>

                      <h3 className="mt-4 font-display text-lg font-bold transition-colors group-hover:text-ax-blue dark:group-hover:text-ax-yellow">
                        {t.name}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">
                        {t.description}
                      </p>

                      <div className="mt-5 flex items-center gap-4 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
                        <span className="flex items-center gap-1.5">
                          <Users className="size-3.5" />
                          {t.maxTeams} teams
                        </span>
                        {t.startsAt && <span>{formatDate(t.startsAt)}</span>}
                      </div>
                    </Card>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      )}
    </div>
  );
}
