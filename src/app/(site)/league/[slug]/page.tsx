import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Trophy, Users } from "lucide-react";
import { Card, Chip } from "@/components/ui";
import { TournamentView } from "@/components/tournament";
import { Reveal } from "@/components/motion";
import { getTournamentBySlug } from "@/lib/queries";
import { TOURNAMENT_FORMATS, TIEBREAKERS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getTournamentBySlug(slug);
  if (!data) return { title: "Tournament not found" };
  return { title: data.tournament.name, description: data.tournament.description };
}

export default async function TournamentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getTournamentBySlug(slug);
  if (!data) notFound();

  const { tournament, teams, matches, standings, topScorers } = data;
  const format = TOURNAMENT_FORMATS.find((f) => f.key === tournament.format);
  const leader = standings[0];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <Link
        href="/league"
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-ax-blue"
      >
        <ArrowLeft className="size-4" /> All tournaments
      </Link>

      <Reveal className="mt-6">
        <Card className="relative overflow-hidden">
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(120deg, #203FD7 0%, #162B93 100%)" }}
          />
          <div className="ax-grid-bg absolute inset-0 opacity-10" />
          <div className="relative p-8 text-white sm:p-12">
            <div className="flex flex-wrap gap-2">
              <Chip className="border-white/25 bg-white/15 text-white">{tournament.sport}</Chip>
              {format && (
                <Chip className="border-white/25 bg-white/15 text-white">{format.label}</Chip>
              )}
            </div>
            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              {tournament.name}
            </h1>
            {tournament.description && (
              <p className="mt-3 max-w-2xl text-white/80">{tournament.description}</p>
            )}

            <div className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Users, label: "Teams", value: teams.length || tournament.maxTeams },
                { icon: CalendarDays, label: "Matches", value: matches.length },
                {
                  icon: Trophy,
                  label: "Leader",
                  value: leader?.team ?? "—",
                },
                {
                  icon: Users,
                  label: "Squad size",
                  value: `${tournament.teamSize}-a-side`,
                },
              ].map(({ icon: Icon, label, value }) => (
                <div
                  key={label}
                  className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur"
                >
                  <Icon className="size-4 text-white/65" />
                  <p className="mt-2 truncate font-display text-base font-extrabold">{value}</p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-wider text-white/65">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </Reveal>

      <div className="mt-8">
        <TournamentView
          tournament={tournament}
          teams={teams}
          matches={matches}
          standings={standings}
          topScorers={topScorers}
        />
      </div>

      {/* Rules */}
      <Reveal className="mt-12">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold">Competition rules</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Points</p>
              <p className="mt-1.5 text-sm font-medium">
                Win {tournament.pointsWin ?? 3} · Draw {tournament.pointsDraw ?? 1} · Loss{" "}
                {tournament.pointsLoss ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Tiebreakers
              </p>
              <p className="mt-1.5 text-sm font-medium">
                {(tournament.tiebreakers ?? ["goal_difference", "goals_for"])
                  .map((t) => TIEBREAKERS.find((x) => x.key === t)?.label ?? t)
                  .join(" → ")}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Venues</p>
              <p className="mt-1.5 text-sm font-medium">
                {tournament.venues?.length ? tournament.venues.join(", ") : "MIU campus"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Starts</p>
              <p className="mt-1.5 text-sm font-medium">
                {tournament.startsAt ? formatDate(tournament.startsAt) : "TBA"}
              </p>
            </div>
          </div>
          {tournament.rules && (
            <p className="mt-5 whitespace-pre-line border-t border-[var(--border)] pt-5 text-sm leading-relaxed text-[var(--text-muted)]">
              {tournament.rules}
            </p>
          )}
        </Card>
      </Reveal>
    </div>
  );
}
