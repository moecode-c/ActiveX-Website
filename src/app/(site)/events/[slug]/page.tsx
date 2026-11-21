import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Zap,
  HeartHandshake,
} from "lucide-react";
import { Card, Chip, Progress } from "@/components/ui";
import { EventRegister } from "@/components/event-register";
import { Reveal } from "@/components/motion";
import { getEventBySlug } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { connectDB, hasDB } from "@/lib/db";
import { Registration } from "@/models";
import { EVENT_TYPES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Event not found" };
  return { title: event.title, description: event.description?.slice(0, 160) };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [event, session] = await Promise.all([getEventBySlug(slug), getSession()]);
  if (!event) notFound();

  const meta = EVENT_TYPES.find((t) => t.key === event.type) ?? EVENT_TYPES[0];
  const full = Boolean(event.capacity && (event.registeredCount ?? 0) >= event.capacity);

  let registration: { status: string } | null = null;
  if (session && hasDB()) {
    await connectDB();
    const reg = await Registration.findOne({ event: event._id, user: session.sub })
      .select("status")
      .lean();
    if (reg && reg.status !== "cancelled") registration = { status: reg.status };
  }

  const facts = [
    { icon: CalendarDays, label: "Date", value: formatDate(event.startsAt) },
    {
      icon: Clock,
      label: "Time",
      value: event.endsAt
        ? `${formatTime(event.startsAt)} – ${formatTime(event.endsAt)}`
        : formatTime(event.startsAt),
    },
    { icon: MapPin, label: "Venue", value: event.venue || "To be announced" },
    { icon: Zap, label: "Reward", value: `${event.xpValue ?? 0} XP` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <Link
        href="/events" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-ax-blue dark:hover:text-ax-blue-300"
      >
        <ArrowLeft className="size-4" /> All events
      </Link>

      <Reveal className="mt-6">
        <div
          className="relative overflow-hidden border border-[var(--border)]" style={{
            background: `linear-gradient(135deg, ${meta.color}26 0%, ${meta.color}0A 55%, transparent 100%)`,
          }}
        >
          <div className="ax-grid-bg absolute inset-0 opacity-40" />
          {event.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.coverImage} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          <div className="relative p-7 sm:p-12">
            <div className="flex flex-wrap items-center gap-2">
              <Chip color={meta.color} dot className="bg-[var(--bg-elevated)]/90 backdrop-blur">
                {meta.label}
              </Chip>
              {event.volunteerEvent && (
                <Chip color="#4C9F70" dot className="bg-[var(--bg-elevated)]/90 backdrop-blur">
                  <HeartHandshake className="size-3" />
                  Volunteering
                </Chip>
              )}
              {full && (
                <Chip color="#FF4D6D" dot className="bg-[var(--bg-elevated)]/90 backdrop-blur">
                  Waitlist only
                </Chip>
              )}
            </div>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              {event.title}
            </h1>
          </div>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          <Reveal>
            <Card className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden sm:grid-cols-4 sm:divide-y-0">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="p-4">
                  <Icon className="size-4 text-[var(--text-muted)]" />
                  <p className="mt-2.5 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    {label}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold">{value}</p>
                </div>
              ))}
            </Card>
          </Reveal>

          {event.description && (
            <Reveal delay={0.05}>
              <h2 className="font-display text-xl font-bold">About this event</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-[var(--text-muted)]">
                {event.description}
              </p>
            </Reveal>
          )}

          {Boolean(event.tags?.length) && (
            <Reveal delay={0.08} className="flex flex-wrap gap-2">
              {event.tags?.map((t) => (
                <Chip key={t}>#{t}</Chip>
              ))}
            </Reveal>
          )}

          {Boolean(event.gallery?.length) && (
            <Reveal delay={0.1}>
              <h2 className="font-display text-xl font-bold">Gallery</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {event.gallery?.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={src}
                    src={src}
                    alt={`${event.title} photo ${i + 1}`}
                    className="aspect-4/3 w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                  />
                ))}
              </div>
            </Reveal>
          )}

          {event.mapUrl && (
            <Reveal delay={0.12}>
              <a
                href={event.mapUrl}
                target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-ax-blue hover:underline dark:text-ax-yellow"
              >
                <MapPin className="size-4" /> Open venue in maps
              </a>
            </Reveal>
          )}
        </div>

        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <EventRegister
            eventId={event._id}
            startsAt={event.startsAt}
            signedIn={Boolean(session)}
            registration={registration}
            full={full}
            tracksAttendance={event.tracksAttendance !== false}
          />

          {Boolean(event.capacity) && (
            <Card className="p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 font-medium">
                  <Users className="size-4 text-[var(--text-muted)]" />
                  Spots
                </span>
                <span className="font-display font-bold tabular-nums">
                  {event.registeredCount ?? 0} / {event.capacity}
                </span>
              </div>
              <Progress
                label="Spots taken"
                value={((event.registeredCount ?? 0) / (event.capacity || 1)) * 100}
                className="mt-3"
              />
              <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                {full
                  ? "This event is full — registering adds you to the waitlist."
                  : `${(event.capacity ?? 0) - (event.registeredCount ?? 0)} spots still open.`}
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
