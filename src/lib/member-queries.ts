import { connectDB, hasDB } from "@/lib/db";
import {
  Announcement,
  AnnouncementRead,
  Attendance,
  Badge,
  ClubEvent,
  Quiz,
  QuizAttempt,
  Registration,
  User,
  UserBadge,
  XpLedger,
} from "@/models";
import * as demo from "@/lib/demo";
import { plain } from "@/lib/queries";
import { getStreakWeeks } from "@/lib/gamification";
import { scoreRecommendations } from "@/lib/gamification";
import {
  BADGES,
  DEFAULT_LEVELS,
  DELEGATE,
  isDelegateTrack,
  levelFor,
  type MembershipTrack,
} from "@/lib/constants";
import { ageTurningToday, isBirthdayToday, weekKey } from "@/lib/utils";
import type { AnnouncementVM, BadgeVM, EventVM, QuizVM } from "@/lib/types";

async function db() {
  if (!hasDB()) return false;
  try {
    await connectDB();
    return true;
  } catch {
    return false;
  }
}

export interface MemberProfileVM {
  _id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  role: string;
  /** "delegate" means they belong to the club without a department. */
  membership: MembershipTrack;
  departmentName: string | null;
  departmentColor: string;
  xpLifetime: number;
  xpSeason: number;
  streakWeeks: number;
  longestStreak: number;
  freezeTokens: number;
  volunteerHours: number;
  attendanceCount: number;
  qrCode: string;
  interests: string[];
  joinedAt: string;
  rank: number;
  /** True only on the day itself — the dashboard throws them a party. */
  birthdayToday: boolean;
  /** The age they reach today, when the birth year is on file. */
  turningAge: number | null;
}

export interface DashboardVM {
  member: MemberProfileVM;
  level: ReturnType<typeof levelFor>;
  nextEvent: (EventVM & { registrationStatus: string }) | null;
  myActivities: (EventVM & { registrationStatus: string })[];
  announcements: (AnnouncementVM & { unread: boolean })[];
  recommended: EventVM[];
  streakWeeks: { key: string; label: string; active: boolean }[];
  miniLeaderboard: { _id: string; rank: number; name: string; avatar: string; xpSeason: number }[];
  badges: BadgeVM[];
  nextBadge: BadgeVM | null;
  openQuizzes: (QuizVM & { attempted: boolean })[];
}

/* ── Demo fallback ─────────────────────────────────────────── */

function demoDashboard(): DashboardVM {
  const member = {
    ...demo.demoMember,
    membership: "department",
    departmentName: null,
    departmentColor: "#FED501",
    birthdayToday: false,
    turningAge: null,
    joinedAt: new Date(Date.now() - 300 * 86400000).toISOString(),
  } as unknown as MemberProfileVM;

  const registered = demo.demoEvents.slice(0, 3).map((e) => ({
    ...e,
    registrationStatus: "registered",
  })) as unknown as (EventVM & { registrationStatus: string })[];

  const weeks = Array.from({ length: 7 }, (_, i) => ({
    key: `w${i}`,
    label: new Date(Date.now() - (6 - i) * 7 * 86400000).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    }),
    active: i !== 2,
  }));

  return {
    member,
    level: levelFor(member.xpLifetime, DEFAULT_LEVELS),
    nextEvent: registered[0] ?? null,
    myActivities: registered,
    announcements: demo.demoAnnouncements.map((a, i) => ({
      ...a,
      unread: i === 0,
    })) as unknown as (AnnouncementVM & { unread: boolean })[],
    recommended: demo.demoEvents.slice(2, 5) as EventVM[],
    streakWeeks: weeks,
    miniLeaderboard: demo.demoLeaderboard.slice(0, 3).map((l) => ({
      _id: l._id,
      rank: l.rank,
      name: l.name,
      avatar: "",
      xpSeason: l.xpSeason,
    })),
    badges: demo.demoBadges.filter((b) => b.earned) as BadgeVM[],
    nextBadge: (demo.demoBadges.find((b) => !b.earned) as BadgeVM) ?? null,
    openQuizzes: demo.demoQuizzes.map((q) => ({ ...q, attempted: false })) as unknown as (QuizVM & {
      attempted: boolean;
    })[],
  };
}

/* ── Real dashboard ────────────────────────────────────────── */

export async function getDashboard(userId: string): Promise<DashboardVM> {
  if (!(await db())) return demoDashboard();

  const user = await User.findById(userId).populate("department", "name color").lean();
  if (!user) return demoDashboard();

  const dept = user.department as unknown as { _id?: unknown; name?: string; color?: string } | null;
  const now = new Date();

  const [
    registrations,
    announcementRows,
    reads,
    upcomingAll,
    leaderRows,
    earnedBadges,
    allBadges,
    quizzes,
    attempts,
    rank,
    attendance,
  ] = await Promise.all([
    // "no_show" belongs here too: leaving it out hid every missed session, so
    // the activities page had a Missed row style it could never reach and a
    // turnout figure that was always 100%.
    Registration.find({
      user: userId,
      status: { $in: ["registered", "waitlisted", "attended", "no_show"] },
    })
      .populate("event")
      .sort({ registeredAt: -1 })
      .limit(50)
      .lean(),
    Announcement.find({
      publishAt: { $lte: now },
      $and: [
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
        {
          $or: [
            { audience: "club" },
            ...(dept?._id ? [{ audience: "departments", departments: dept._id }] : []),
          ],
        },
      ],
    })
      .sort({ pinned: -1, publishAt: -1 })
      .limit(8)
      .populate("author", "name avatar")
      .populate("departments", "name color")
      .lean(),
    AnnouncementRead.find({ user: userId }).select("announcement").lean(),
    ClubEvent.find({ status: "published", startsAt: { $gte: now } })
      .sort({ startsAt: 1 })
      .limit(40)
      .lean(),
    User.find({ status: "active" })
      .sort({ xpSeason: -1 })
      .limit(3)
      .select("name avatar xpSeason")
      .lean(),
    UserBadge.find({ user: userId }).populate("badge").sort({ awardedAt: -1 }).lean(),
    Badge.find().sort({ order: 1 }).lean(),
    Quiz.find({
      status: { $in: ["scheduled", "open", "published"] },
      closesAt: { $gte: new Date(now.getTime() - 14 * 86400000) },
    })
      .sort({ opensAt: 1 })
      .limit(5)
      .select("-questions")
      .lean(),
    QuizAttempt.find({ user: userId }).select("quiz submittedAt").lean(),
    User.countDocuments({ status: "active", xpSeason: { $gt: user.xpSeason } }),
    Attendance.find({ user: userId }).populate("event", "type").select("event").lean(),
  ]);

  const readIds = new Set(reads.map((r) => String(r.announcement)));
  const earnedIds = new Set(earnedBadges.map((b) => String((b.badge as { _id?: unknown })?._id)));

  const myActivities = registrations
    .filter((r) => r.event)
    .map((r) => ({
      ...(r.event as unknown as EventVM),
      registrationStatus: r.status,
    }));

  const registeredEventIds = new Set(myActivities.map((e) => String(e._id)));

  const nextEvent =
    myActivities
      .filter((e) => new Date(e.startsAt) >= now && e.registrationStatus !== "attended")
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0] ?? null;

  const attendedTypes = attendance
    .map((a) => (a.event as unknown as { type?: string })?.type)
    .filter(Boolean) as string[];

  const recommended = scoreRecommendations(
    upcomingAll.filter((e) => !registeredEventIds.has(String(e._id))) as unknown as EventVM[],
    [...(user.interests ?? []), ...(user.sportBackground?.sports ?? [])],
    attendedTypes,
  ).slice(0, 3);

  const attemptedQuizIds = new Set(attempts.map((a) => String(a.quiz)));

  return plain<DashboardVM>({
    member: {
      _id: String(user._id),
      name: user.name,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      membership: isDelegateTrack(user.membership) ? "delegate" : "department",
      departmentName: isDelegateTrack(user.membership) ? null : (dept?.name ?? null),
      departmentColor: isDelegateTrack(user.membership)
        ? DELEGATE.color
        : (dept?.color ?? "#FED501"),
      xpLifetime: user.xpLifetime,
      xpSeason: user.xpSeason,
      streakWeeks: user.streakWeeks,
      longestStreak: user.longestStreak,
      freezeTokens: user.freezeTokens,
      volunteerHours: user.volunteerHours,
      attendanceCount: user.attendanceCount,
      qrCode: user.qrCode,
      interests: user.interests ?? [],
      joinedAt: user.joinedAt,
      rank: rank + 1,
      birthdayToday: isBirthdayToday(user.dateOfBirth),
      turningAge: isBirthdayToday(user.dateOfBirth) ? ageTurningToday(user.dateOfBirth) : null,
    },
    level: levelFor(user.xpLifetime, DEFAULT_LEVELS),
    nextEvent,
    myActivities: myActivities.slice(0, 8),
    announcements: announcementRows.map((a) => ({
      ...a,
      unread: !readIds.has(String(a._id)),
    })),
    recommended,
    streakWeeks: await getStreakWeeks(userId),
    miniLeaderboard: leaderRows.map((u, i) => ({
      _id: String(u._id),
      rank: i + 1,
      name: u.name,
      avatar: u.avatar,
      xpSeason: u.xpSeason,
    })),
    badges: earnedBadges.map((b) => ({ ...(b.badge as object), earned: true, earnedAt: b.awardedAt })),
    nextBadge: allBadges.find((b) => !earnedIds.has(String(b._id))) ?? null,
    openQuizzes: quizzes.map((q) => ({
      ...q,
      attempted: attemptedQuizIds.has(String(q._id)),
    })),
  });
}

/* ── Personal analytics ────────────────────────────────────── */

export interface MemberAnalyticsVM {
  attended: number;
  registered: number;
  missed: number;
  attendanceRate: number;
  volunteerHours: number;
  heatmap: { date: string; sessions: number }[];
  xpSeries: { week: string; xp: number }[];
  sportBreakdown: { sport: string; sessions: number }[];
  vsDepartment: { you: number; average: number };
  ledger: { amount: number; reason: string; createdAt: string }[];
}

export async function getMemberAnalytics(userId: string): Promise<MemberAnalyticsVM> {
  if (!(await db())) {
    return {
      attended: 52,
      registered: 64,
      missed: 12,
      attendanceRate: 81,
      volunteerHours: 34,
      heatmap: demo.demoActivitySeries.map((d) => ({ date: d.date, sessions: d.sessions })),
      xpSeries: demo.demoActivitySeries.map((d) => ({ week: d.week, xp: d.xp })),
      sportBreakdown: [
        { sport: "Football", sessions: 18 },
        { sport: "Padel", sessions: 9 },
        { sport: "Gym", sessions: 14 },
        { sport: "Volleyball", sessions: 5 },
        { sport: "Social", sessions: 6 },
      ],
      vsDepartment: { you: 81, average: 68 },
      ledger: [
        { amount: 100, reason: "Checked in to Basketball 3v3 Night", createdAt: new Date().toISOString() },
        { amount: 50, reason: "Weekly streak maintained", createdAt: new Date().toISOString() },
      ],
    };
  }

  const [user, attendanceRows, registrations, ledger] = await Promise.all([
    User.findById(userId).select("volunteerHours department").lean(),
    Attendance.find({ user: userId })
      .populate("event", "type title startsAt")
      .select("checkedInAt volunteerHours event")
      .lean(),
    Registration.countDocuments({ user: userId, status: { $ne: "cancelled" } }),
    XpLedger.find({ user: userId }).sort({ createdAt: -1 }).limit(200).lean(),
  ]);

  const attended = attendanceRows.length;
  const missed = Math.max(0, registrations - attended);

  // 26-week heatmap
  const byWeek = new Map<string, number>();
  for (const a of attendanceRows) {
    const key = weekKey(new Date(a.checkedInAt));
    byWeek.set(key, (byWeek.get(key) ?? 0) + 1);
  }
  const heatmap: { date: string; sessions: number }[] = [];
  const cursor = new Date();
  for (let i = 25; i >= 0; i--) {
    const d = new Date(cursor.getTime() - i * 7 * 86400000);
    const key = weekKey(d);
    heatmap.push({ date: d.toISOString(), sessions: byWeek.get(key) ?? 0 });
  }

  // XP by week
  const xpByWeek = new Map<string, number>();
  for (const l of ledger) {
    const key = weekKey(new Date(l.createdAt as unknown as string));
    xpByWeek.set(key, (xpByWeek.get(key) ?? 0) + l.amount);
  }
  const xpSeries = heatmap.map((h, i) => ({
    week: `W${i + 1}`,
    xp: xpByWeek.get(weekKey(new Date(h.date))) ?? 0,
  }));

  // Sport / type breakdown
  const byType = new Map<string, number>();
  for (const a of attendanceRows) {
    const type = (a.event as unknown as { type?: string })?.type ?? "other";
    byType.set(type, (byType.get(type) ?? 0) + 1);
  }

  // vs department average
  let average = 0;
  if (user?.department) {
    const peers = await User.find({ department: user.department, status: "active" })
      .select("attendanceCount")
      .lean();
    const peerRegs = peers.length
      ? peers.reduce((a, p) => a + (p.attendanceCount ?? 0), 0) / peers.length
      : 0;
    average = Math.round(peerRegs);
  }

  return plain<MemberAnalyticsVM>({
    attended,
    registered: registrations,
    missed,
    attendanceRate: registrations ? Math.round((attended / registrations) * 100) : 0,
    volunteerHours: user?.volunteerHours ?? 0,
    heatmap,
    xpSeries,
    sportBreakdown: [...byType.entries()].map(([sport, sessions]) => ({
      sport: sport.charAt(0).toUpperCase() + sport.slice(1),
      sessions,
    })),
    vsDepartment: { you: attended, average },
    ledger: ledger.slice(0, 50).map((l) => ({
      amount: l.amount,
      reason: l.reason,
      createdAt: l.createdAt as unknown as string,
    })),
  });
}

/* ── Public profile ────────────────────────────────────────── */

export async function getPublicProfile(username: string) {
  if (!(await db())) {
    // No fallback: an unknown username has to miss here, or every bogus URL
    // renders the first demo member's profile under someone else's name.
    const m = demo.demoMembers.find((x) => x.username === username);
    if (!m) return null;
    return {
      member: m,
      badges: demo.demoBadges.filter((b) => b.earned),
      level: levelFor(m.xpLifetime, DEFAULT_LEVELS),
      rank: 1,
    };
  }

  const user = await User.findOne({ username, status: { $in: ["active", "alumni"] } })
    .populate("department", "name color")
    .lean();
  if (!user) return null;

  const [badges, rank] = await Promise.all([
    UserBadge.find({ user: user._id }).populate("badge").lean(),
    User.countDocuments({ status: "active", xpSeason: { $gt: user.xpSeason } }),
  ]);

  const dept = user.department as unknown as { name?: string; color?: string } | null;

  return plain<Record<string, unknown>>({
    member: {
      ...user,
      departmentName: dept?.name ?? null,
      departmentColor: dept?.color ?? "#FED501",
    },
    badges: badges.map((b) => b.badge),
    level: levelFor(user.xpLifetime, DEFAULT_LEVELS),
    rank: rank + 1,
  });
}

/** Seeded badge definitions, for showing locked ones on the member side. */
export function allBadgeDefs(): BadgeVM[] {
  return BADGES as BadgeVM[];
}
