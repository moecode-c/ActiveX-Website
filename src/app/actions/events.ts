"use server";

import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { ClubEvent, Registration, Attendance, User } from "@/models";
import { getSession, assertPermission, audit } from "@/lib/auth";
import { awardXp } from "@/lib/gamification";
import { slugify, randomCode } from "@/lib/utils";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

/* ── Member actions ────────────────────────────────────────── */

export async function registerForEvent(eventId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await getSession();
  if (!session || session.status !== "active") return { ok: false, error: "Please log in first." };

  await connectDB();
  const event = await ClubEvent.findById(eventId);
  if (!event) return { ok: false, error: "Event not found." };
  if (event.status !== "published") return { ok: false, error: "This event is not open." };

  const now = new Date();
  if (event.registrationOpensAt && now < event.registrationOpensAt)
    return { ok: false, error: "Registration has not opened yet." };
  if (event.registrationClosesAt && now > event.registrationClosesAt)
    return { ok: false, error: "Registration has closed." };

  const existing = await Registration.findOne({ event: eventId, user: session.sub });
  if (existing && existing.status !== "cancelled")
    return { ok: false, error: "You are already registered." };

  const taken = await Registration.countDocuments({
    event: eventId,
    status: { $in: ["registered", "attended"] },
  });
  let full = Boolean(event.capacity) && taken >= event.capacity;

  let reg;
  if (existing) {
    existing.status = full ? "waitlisted" : "registered";
    existing.registeredAt = now;
    reg = await existing.save();
  } else {
    reg = await Registration.create({
      event: eventId,
      user: session.sub,
      status: full ? "waitlisted" : "registered",
      registeredAt: now,
      waitlistPosition: full ? taken - event.capacity + 1 : 0,
    });
  }

  // The count above can be stale: when sign-ups open, many people read "one
  // spot left" at once and all take it. Now that this one is written, look
  // at who really holds the first `capacity` places, earliest first, and
  // step back to the waitlist if it isn't us.
  if (!full && event.capacity) {
    const seated = await Registration.find({
      event: eventId,
      status: { $in: ["registered", "attended"] },
    })
      .sort({ registeredAt: 1, _id: 1 })
      .limit(event.capacity)
      .select("_id")
      .lean();
    if (!seated.some((r) => String(r._id) === String(reg._id))) {
      reg.status = "waitlisted";
      reg.waitlistPosition = 1;
      await reg.save();
      full = true;
    }
  }

  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: full ? "Added to the waitlist — we'll promote you if a spot opens." : "You're in.",
  };
}

export async function cancelRegistration(eventId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await getSession();
  if (!session) return { ok: false, error: "Please log in first." };

  await connectDB();
  const reg = await Registration.findOne({ event: eventId, user: session.sub });
  if (!reg) return { ok: false, error: "You are not registered." };
  if (reg.status === "attended") return { ok: false, error: "You already attended this event." };

  reg.status = "cancelled";
  await reg.save();
  await promoteFromWaitlist(eventId);

  const event = await ClubEvent.findById(eventId).select("slug").lean();
  if (event) revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard");
  return { ok: true, message: "Registration cancelled." };
}

async function promoteFromWaitlist(eventId: string) {
  const event = await ClubEvent.findById(eventId).select("capacity").lean();
  if (!event?.capacity) return;
  const taken = await Registration.countDocuments({
    event: eventId,
    status: { $in: ["registered", "attended"] },
  });
  const openSpots = event.capacity - taken;
  if (openSpots <= 0) return;

  const waiting = await Registration.find({ event: eventId, status: "waitlisted" })
    .sort({ waitlistPosition: 1, registeredAt: 1 })
    .limit(openSpots);

  for (const reg of waiting) {
    reg.status = "registered";
    reg.waitlistPosition = 0;
    await reg.save();
  }
}

/* ── Check-in ──────────────────────────────────────────────── */

/** A member scans the event's QR code. */
export async function checkInWithEventCode(code: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await getSession();
  if (!session || session.status !== "active") return { ok: false, error: "Please log in first." };

  await connectDB();
  const event = await ClubEvent.findOne({ checkInCode: code.trim().toUpperCase() });
  if (!event) return { ok: false, error: "That code doesn't match any event." };

  return performCheckIn(String(event._id), session.sub, "qr_event", session.sub);
}

/** An admin scans a member's personal QR code at the door. */
export async function checkInMember(
  eventId: string,
  memberQr: string,
): Promise<ActionResult & { member?: { name: string; xp: number } }> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("attendance.scan");

  await connectDB();
  const member = await User.findOne({
    $or: [{ qrCode: memberQr.trim() }, { username: memberQr.trim().toLowerCase() }],
  }).select("name status");
  if (!member) return { ok: false, error: "No member matches that code." };
  if (member.status !== "active") return { ok: false, error: `${member.name} is not an active member.` };

  const result = await performCheckIn(eventId, String(member._id), "qr_member", session.sub);
  if (!result.ok) return result;
  return { ...result, member: { name: member.name, xp: 0 } };
}

export async function manualCheckIn(
  eventId: string,
  userId: string,
  reason: string,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("attendance.scan");
  await connectDB();
  return performCheckIn(eventId, userId, "manual", session.sub, reason);
}

async function performCheckIn(
  eventId: string,
  userId: string,
  method: "qr_member" | "qr_event" | "manual",
  byUserId: string,
  overrideReason = "",
): Promise<ActionResult> {
  const event = await ClubEvent.findById(eventId);
  if (!event) return { ok: false, error: "Event not found." };
  // Including manual check-in: if nobody is taking attendance, there is no
  // record to make here by any route.
  if (event.tracksAttendance === false) {
    return { ok: false, error: "This event doesn't take attendance." };
  }

  const now = new Date();
  const opens = new Date(
    event.startsAt.getTime() - (event.checkInOpensMinutesBefore ?? 30) * 60000,
  );
  const closes = new Date((event.endsAt ?? event.startsAt).getTime() + 3 * 3600000);

  if (method !== "manual" && (now < opens || now > closes)) {
    return { ok: false, error: "Check-in is not open for this event right now." };
  }

  const already = await Attendance.findOne({ event: eventId, user: userId });
  if (already) return { ok: false, error: "Already checked in." };

  await Attendance.create({
    event: eventId,
    user: userId,
    method,
    checkedInBy: byUserId,
    overrideReason,
    late: now > event.startsAt,
    volunteerHours: event.volunteerEvent
      ? Math.max(
          1,
          Math.round(
            ((event.endsAt ?? event.startsAt).getTime() - event.startsAt.getTime()) / 3600000,
          ),
        )
      : 0,
  });

  await Registration.findOneAndUpdate(
    { event: eventId, user: userId },
    { status: "attended" },
    { upsert: true, setDefaultsOnInsert: true },
  );

  await User.findByIdAndUpdate(userId, { $inc: { attendanceCount: 1 } });

  await awardXp({
    userId,
    amount: event.xpValue ?? 50,
    reason: `Checked in to ${event.title}`,
    ruleKey: event.type === "training" ? "attend_session" : "attend_event",
    sourceType: "event",
    sourceId: String(event._id),
  });

  revalidatePath("/dashboard");
  revalidatePath(`/admin/attendance/${eventId}`);
  return { ok: true, message: "Checked in." };
}

/* ── Admin: event CRUD ─────────────────────────────────────── */

export interface EventInput {
  id?: string;
  title: string;
  description: string;
  type: string;
  startsAt: string;
  endsAt?: string;
  venue?: string;
  mapUrl?: string;
  capacity?: number;
  xpValue?: number;
  status?: string;
  tags?: string[];
  coverImage?: string;
  gallery?: string[];
  membersOnly?: boolean;
  volunteerEvent?: boolean;
  countsForStreak?: boolean;
  tracksAttendance?: boolean;
  registrationOpensAt?: string;
  registrationClosesAt?: string;
  /** Repeat weekly for N additional weeks. */
  repeatWeeks?: number;
}

export async function saveEvent(input: EventInput): Promise<ActionResult & { slug?: string }> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("events.manage");
  await connectDB();

  const base = {
    title: input.title,
    description: input.description,
    type: input.type,
    startsAt: new Date(input.startsAt),
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    venue: input.venue ?? "",
    mapUrl: input.mapUrl ?? "",
    capacity: input.capacity ?? 0,
    xpValue: input.xpValue ?? 50,
    status: input.status ?? "draft",
    tags: input.tags ?? [],
    coverImage: input.coverImage ?? "",
    gallery: input.gallery ?? [],
    membersOnly: input.membersOnly ?? true,
    volunteerEvent: input.volunteerEvent ?? false,
    countsForStreak: input.countsForStreak ?? true,
    tracksAttendance: input.tracksAttendance ?? true,
    registrationOpensAt: input.registrationOpensAt ? new Date(input.registrationOpensAt) : null,
    registrationClosesAt: input.registrationClosesAt ? new Date(input.registrationClosesAt) : null,
  };

  if (input.id) {
    const updated = await ClubEvent.findByIdAndUpdate(input.id, base, { new: true });
    if (!updated) return { ok: false, error: "Event not found." };
    await audit({
      actor: session,
      action: "event.update",
      entityType: "ClubEvent",
      entityId: input.id,
      summary: `Updated event "${input.title}"`,
    });
    revalidatePath("/events");
    revalidatePath(`/events/${updated.slug}`);
    return { ok: true, message: "Event saved.", slug: updated.slug };
  }

  const groupId = input.repeatWeeks ? randomCode(8) : "";
  const occurrences = Math.max(1, (input.repeatWeeks ?? 0) + 1);
  let firstSlug = "";

  for (let i = 0; i < occurrences; i++) {
    const startsAt = new Date(base.startsAt.getTime() + i * 7 * 86400000);
    const endsAt = base.endsAt ? new Date(base.endsAt.getTime() + i * 7 * 86400000) : null;
    const title = occurrences > 1 ? `${input.title} — Week ${i + 1}` : input.title;

    let slug = slugify(title);
    if (await ClubEvent.exists({ slug })) slug = `${slug}-${randomCode(4).toLowerCase()}`;
    if (!firstSlug) firstSlug = slug;

    await ClubEvent.create({
      ...base,
      title,
      slug,
      startsAt,
      endsAt,
      checkInCode: randomCode(6),
      recurrenceGroup: groupId,
      createdBy: session.sub,
    });
  }

  await audit({
    actor: session,
    action: "event.create",
    entityType: "ClubEvent",
    summary: `Created ${occurrences} event(s): "${input.title}"`,
  });

  revalidatePath("/events");
  revalidatePath("/admin/events");
  return { ok: true, message: `${occurrences} event(s) created.`, slug: firstSlug };
}

export async function setEventStatus(id: string, status: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("events.manage");
  await connectDB();
  const event = await ClubEvent.findByIdAndUpdate(id, { status }, { new: true });
  if (!event) return { ok: false, error: "Event not found." };
  await audit({
    actor: session,
    action: "event.status",
    entityType: "ClubEvent",
    entityId: id,
    summary: `Set "${event.title}" to ${status}`,
  });
  revalidatePath("/events");
  revalidatePath("/admin/events");
  return { ok: true, message: `Event ${status}.` };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("events.manage");
  await connectDB();
  const event = await ClubEvent.findById(id).select("title").lean();
  await ClubEvent.findByIdAndDelete(id);
  await Registration.deleteMany({ event: id });
  await Attendance.deleteMany({ event: id });
  await audit({
    actor: session,
    action: "event.delete",
    entityType: "ClubEvent",
    entityId: id,
    summary: `Deleted event "${event?.title ?? id}"`,
  });
  revalidatePath("/admin/events");
  return { ok: true, message: "Event deleted." };
}
