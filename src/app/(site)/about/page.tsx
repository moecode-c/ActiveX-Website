import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Crown, Star } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, Button, Card, Chip } from "@/components/ui";
import { Stamp } from "@/components/brand";
import { Counter, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { getClubStats, getDepartmentBoard, getLeadership } from "@/lib/queries";
import { CLUB, ROLE_LABEL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About",
  description: "Who ActiveX is, how the club is organised, and what we stand for.",
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [departments, leadership, stats] = await Promise.all([
    getDepartmentBoard(),
    getLeadership(),
    getClubStats(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow="The club"
        title="We are ActiveX"
        description={`The sports club at ${CLUB.university}. We train, we compete, we volunteer, and we keep each other showing up.`}
      />

      {/* Manifesto */}
      <Reveal>
        <Card className="relative overflow-hidden">
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(120deg, #203FD7 0%, #162B93 100%)" }}
          />
          <div className="ax-grid-bg absolute inset-0 opacity-10" />
          <div className="relative grid items-center gap-10 p-8 text-white sm:p-14 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Chip className="border-white/25 bg-white/15 text-white">Our line</Chip>
              <h2 className="mt-5 font-display text-4xl font-extrabold leading-tight sm:text-5xl">
                You didn&apos;t QUIT.
                <br />
                You paused.
              </h2>
              <div className="mt-6 space-y-4 text-white/85">
                <p>
                  Everyone stops at some point. Exams hit, injuries happen, life gets loud. The
                  club was built around the idea that stopping is not the end of anything — it is
                  a pause.
                </p>
                <p>
                  So we built a platform that remembers your streak, keeps your badges, and gives
                  you a one-tap way back in the moment you are ready. Line up again.
                </p>
              </div>
              <Link href="/join" className="mt-8 inline-block">
                <Button variant="spark" icon={<ArrowRight className="size-4" />}>
                  Join ActiveX
                </Button>
              </Link>
            </div>
            <div className="mx-auto hidden lg:block">
              <div
                className="rounded-full bg-white/95 p-6"
                style={{ animation: "var(--animate-float)" }}
              >
                <Stamp size={260} />
              </div>
            </div>
          </div>
        </Card>
      </Reveal>

      {/* Numbers */}
      <Reveal className="mt-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active members", value: stats.members },
            { label: "Events run", value: stats.eventsThisSeason },
            { label: "Volunteer hours", value: stats.volunteerHours },
            { label: "Departments", value: stats.departments },
          ].map((s) => (
            <Card key={s.label} className="p-6 text-center">
              <p className="font-display text-4xl font-extrabold ax-gradient-text">
                <Counter to={s.value} />
              </p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{s.label}</p>
            </Card>
          ))}
        </div>
      </Reveal>

      {/* Board */}
      <section className="mt-20">
        <Reveal className="mb-8 text-center">
          <Chip color="#FED501" dot className="mx-auto">
            Leadership
          </Chip>
          <h2 className="mt-3 font-display text-3xl font-extrabold">The board</h2>
          <p className="mx-auto mt-2 max-w-lg text-[var(--text-muted)]">
            One President, Vice Presidents across the club, and one Head per department with
            their Co-Heads.
          </p>
        </Reveal>

        <div className="mx-auto mb-10 flex flex-wrap justify-center gap-4">
          {leadership.presidents.map((p) => (
            <Card key={p.name} className="w-52 p-5 text-center">
              <Avatar name={p.name} src={p.avatar} size={64} ring="#FED501" className="mx-auto" />
              <p className="mt-3 font-display font-bold">{p.name}</p>
              <Chip color="#FED501" className="mx-auto mt-2">
                <Crown className="size-3" />
                President
              </Chip>
            </Card>
          ))}
          {leadership.vicePresidents.map((p) => (
            <Card key={p.name} className="w-52 p-5 text-center">
              <Avatar name={p.name} src={p.avatar} size={64} ring="#203FD7" className="mx-auto" />
              <p className="mt-3 font-display font-bold">{p.name}</p>
              <Chip color="#203FD7" className="mx-auto mt-2">
                <Star className="size-3" />
                Vice President
              </Chip>
            </Card>
          ))}
        </div>

        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <StaggerItem key={d._id}>
              <Card className="h-full p-6">
                <div className="flex items-center gap-2.5">
                  <span className="size-3 rounded-full" style={{ background: d.color }} />
                  <h3 className="font-display text-lg font-bold">{d.name}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  {d.description}
                </p>

                <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
                  {d.head ? (
                    <div className="flex items-center gap-2.5">
                      <Avatar name={d.head.name} src={d.head.avatar} size={32} ring={d.color} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{d.head.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {ROLE_LABEL.head}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">No head assigned yet.</p>
                  )}

                  {Boolean(d.coHeads.length) && (
                    <div>
                      <p className="mb-2 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Co-Heads
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {d.coHeads.map((c) => (
                          <span
                            key={c.name}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] py-0.5 pl-0.5 pr-2.5"
                          >
                            <Avatar name={c.name} src={c.avatar} size={22} />
                            <span className="text-xs font-medium">{c.name}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* How it works */}
      <section className="mt-20">
        <Reveal className="mb-8 text-center">
          <h2 className="font-display text-3xl font-extrabold">How membership works</h2>
        </Reveal>
        <Stagger className="grid gap-5 md:grid-cols-4">
          {[
            {
              n: "01",
              t: "Apply",
              d: "Fill the application, pick three departments, and tell us your sport background.",
            },
            {
              n: "02",
              t: "Interview",
              d: "The board reviews, interviews, and places you where you'll do best.",
            },
            {
              n: "03",
              t: "Show up",
              d: "Register for sessions and scan in at the door. Every check-in earns XP.",
            },
            {
              n: "04",
              t: "Climb",
              d: "Hold your streak, unlock badges, and work up from Rookie to Elite.",
            },
          ].map((s) => (
            <StaggerItem key={s.n}>
              <Card className="h-full p-6">
                <span className="font-display text-3xl font-extrabold text-ax-yellow">{s.n}</span>
                <h3 className="mt-3 font-display text-lg font-bold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{s.d}</p>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}
