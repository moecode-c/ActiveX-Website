import type { Metadata } from "next";
import { EventsBrowser } from "@/components/events-browser";
import { PageHeader } from "@/components/page-header";
import { getAllEvents } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Events",
  description: "Training sessions, matches, workshops and volunteering with ActiveX.",
};

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await getAllEvents();

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow="Calendar"
        title="Events & sessions"
        description="Register, show up, scan in. Every check-in earns XP and keeps your streak alive."
      />
      <EventsBrowser events={events} />
    </div>
  );
}
