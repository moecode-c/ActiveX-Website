import { connectDB } from "@/lib/db";
import { Attendance, Badge, Season, Settings, User, UserBadge, XpLedger, QuizAttempt, Match } from "@/models";
import {
  DEFAULT_LEVELS,
  MAX_FREEZE_TOKENS,
  STREAK_MILESTONES,
  WEEKS_PER_FREEZE_TOKEN,
  levelFor,
  type LevelDef,
} from "@/lib/constants";
import { weekKey, weekStart } from "@/lib/utils";

/* ── XP ────────────────────────────────────────────────────── */

export interface AwardXpInput {
  userId: string;
  amount: number;
  reason: string;
  ruleKey?: string;
  sourceType?: string;
  sourceId?: string;
  awardedBy?: string;
}

/**
 * Writes an immutable ledger row and rolls the user's totals forward.
 * Returns the level before and after so callers can trigger the level-up
 * takeover when it changed.
 */
export async function awardXp(input: AwardXpInput) {
  await connectDB();

  const user = await User.findById(input.userId).select("xpLifetime xpSeason levelKey");
  if (!user) return null;

  const levels = await getLevels();
  const before = levelFor(user.xpLifetime, levels);

  const season = await Season.findOne({ active: true }).select("_id").lean();

  await XpLedger.create({
    user: input.userId,
    amount: input.amount,
    reason: input.reason,
    ruleKey: input.ruleKey ?? "",
    sourceType: input.sourceType ?? "manual",
    sourceId: input.sourceId ?? null,
    season: season?._id ?? null,
    awardedBy: input.awardedBy ?? null,
  });

  user.xpLifetime = Math.max(0, user.xpLifetime + input.amount);
  user.xpSeason = Math.max(0, user.xpSeason + input.amount);

  const after = levelFor(user.xpLifetime, levels);
  user.levelKey = after.level.key;
  await user.save();

  // Side effects that depend on fresh totals
  await touchStreak(input.userId);
  await evaluateBadges(input.userId);

  return {
    leveledUp: after.level.key !== before.level.key,
    from: before.level,
    to: after.level,
    xpLifetime: user.xpLifetime,
    xpSeason: user.xpSeason,
  };
}

export async function getLevels(): Promise<LevelDef[]> {
  const settings = await Settings.findOne({ key: "global" }).select("levels").lean();
  const stored = settings?.levels as LevelDef[] | undefined;
  return Array.isArray(stored) && stored.length ? stored : DEFAULT_LEVELS;
}

export async function getXpRules(): Promise<Record<string, number>> {
  const settings = await Settings.findOne({ key: "global" }).select("xpRules").lean();
  return (settings?.xpRules as Record<string, number>) ?? {};
}

/* ── Streaks ───────────────────────────────────────────────── */

/**
 * Recomputes a member's streak from their attendance history.
 * A week counts when they completed at least one qualifying activity.
 * Week boundary is Saturday (Egypt). Freeze tokens cover one missed week
 * each, earned one per four maintained weeks, capped at two.
 */
export async function touchStreak(userId: string) {
  await connectDB();

  const user = await User.findById(userId).select(
    "streakWeeks longestStreak freezeTokens lastQualifyingWeek",
  );
  if (!user) return null;

  const attendance = await Attendance.find({ user: userId })
    .populate("event", "countsForStreak startsAt")
    .select("checkedInAt event")
    .lean();

  const qualifyingWeeks = new Set<string>();
  for (const a of attendance) {
    const event = a.event as unknown as { countsForStreak?: boolean } | null;
    if (event && event.countsForStreak === false) continue;
    qualifyingWeeks.add(weekKey(new Date(a.checkedInAt)));
  }

  // Walk back week by week from the current week.
  const cursor = weekStart(new Date());
  let streak = 0;
  let freezesUsed = 0;
  const freezesAvailable = user.freezeTokens ?? 0;

  // The current week not being complete yet should not break a streak,
  // so start counting from last week if this week has nothing yet.
  if (!qualifyingWeeks.has(weekKey(cursor))) cursor.setDate(cursor.getDate() - 7);

  for (let i = 0; i < 104; i++) {
    const key = weekKey(cursor);
    if (qualifyingWeeks.has(key)) {
      streak++;
    } else if (freezesUsed < freezesAvailable) {
      freezesUsed++;
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 7);
  }

  user.streakWeeks = streak;
  user.longestStreak = Math.max(user.longestStreak ?? 0, streak);
  user.lastQualifyingWeek = [...qualifyingWeeks].sort().pop() ?? "";
  user.freezeTokens = Math.min(
    MAX_FREEZE_TOKENS,
    Math.max(0, Math.floor(streak / WEEKS_PER_FREEZE_TOKEN) - freezesUsed),
  );
  await user.save();

  return {
    streakWeeks: user.streakWeeks,
    longestStreak: user.longestStreak,
    freezeTokens: user.freezeTokens,
    milestone: STREAK_MILESTONES.filter((m) => streak >= m.weeks).pop() ?? null,
  };
}

/** The last 7 week keys, newest last, with whether each one qualified. */
export async function getStreakWeeks(userId: string, count = 7) {
  await connectDB();
  const attendance = await Attendance.find({ user: userId }).select("checkedInAt").lean();
  const weeks = new Set(attendance.map((a) => weekKey(new Date(a.checkedInAt))));

  const out: { key: string; label: string; active: boolean }[] = [];
  const cursor = weekStart(new Date());
  for (let i = 0; i < count; i++) {
    const key = weekKey(cursor);
    out.unshift({
      key,
      label: cursor.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      active: weeks.has(key),
    });
    cursor.setDate(cursor.getDate() - 7);
  }
  return out;
}

/* ── Badges ────────────────────────────────────────────────── */

/** Metrics the seeded badge conditions are evaluated against. */
export async function computeMetrics(userId: string) {
  await connectDB();

  const [user, attendance, quizWins, mvpCount] = await Promise.all([
    User.findById(userId).select("volunteerHours attendanceCount streakWeeks longestStreak").lean(),
    Attendance.find({ user: userId })
      .populate("event", "startsAt type")
      .select("checkedInAt volunteerHours event")
      .lean(),
    QuizAttempt.countDocuments({ user: userId, score: { $gt: 0 } }),
    Match.countDocuments({ mvp: userId }),
  ]);

  let lateSessions = 0;
  let teamEvents = 0;
  let volunteerHours = 0;

  for (const a of attendance) {
    const event = a.event as unknown as { startsAt?: string; type?: string } | null;
    volunteerHours += a.volunteerHours ?? 0;
    if (event?.startsAt && new Date(event.startsAt).getHours() >= 20) lateSessions++;
    if (event?.type === "match" || event?.type === "training") teamEvents++;
  }

  // A comeback: a gap of 30+ days between two check-ins.
  const sorted = attendance
    .map((a) => new Date(a.checkedInAt).getTime())
    .sort((a, b) => a - b);
  let comebacks = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] >= 30 * 86400000) comebacks++;
  }

  return {
    attendance_count: user?.attendanceCount ?? attendance.length,
    volunteer_hours: Math.max(volunteerHours, user?.volunteerHours ?? 0),
    streak_weeks: Math.max(user?.streakWeeks ?? 0, user?.longestStreak ?? 0),
    late_sessions: lateSessions,
    team_events: teamEvents,
    comebacks,
    trivia_wins: quizWins,
    tournament_wins: mvpCount > 0 ? 1 : 0,
    first_checkins: 0,
    perfect_months: 0,
  } as Record<string, number>;
}

/** Awards any seeded badge whose condition the member now satisfies. */
export async function evaluateBadges(userId: string) {
  await connectDB();

  const [badges, owned, metrics] = await Promise.all([
    Badge.find({ condition: { $ne: null } }).lean(),
    UserBadge.find({ user: userId }).select("badge").lean(),
    computeMetrics(userId),
  ]);

  const ownedIds = new Set(owned.map((b) => String(b.badge)));
  const newlyEarned: string[] = [];

  for (const badge of badges) {
    if (ownedIds.has(String(badge._id))) continue;
    const condition = badge.condition as { metric: string; gte: number } | null;
    if (!condition) continue;
    if ((metrics[condition.metric] ?? 0) >= condition.gte) {
      await UserBadge.create({ user: userId, badge: badge._id });
      newlyEarned.push(badge.name);
    }
  }

  return newlyEarned;
}

export async function grantBadge(userId: string, badgeSlug: string, awardedBy?: string) {
  await connectDB();
  const badge = await Badge.findOne({ slug: badgeSlug });
  if (!badge) return null;
  const existing = await UserBadge.findOne({ user: userId, badge: badge._id });
  if (existing) return badge;
  await UserBadge.create({ user: userId, badge: badge._id, awardedBy: awardedBy ?? null });
  return badge;
}

export async function revokeBadge(userId: string, badgeId: string) {
  await connectDB();
  await UserBadge.deleteOne({ user: userId, badge: badgeId });
}

/* ── Seasons ───────────────────────────────────────────────── */

/**
 * Archives the current season's top 50 into the Hall of Fame, then resets
 * seasonal XP for every member. Lifetime XP is never touched.
 */
export async function startNewSeason(name: string, slug: string) {
  await connectDB();

  const current = await Season.findOne({ active: true });
  if (current) {
    const top = await User.find({ status: "active" })
      .sort({ xpSeason: -1 })
      .limit(50)
      .select("name xpSeason")
      .lean();

    current.archivedLeaderboard = top.map((u, i) => ({
      user: u._id,
      name: u.name,
      xp: u.xpSeason,
      rank: i + 1,
    })) as never;
    current.active = false;
    current.endsAt = new Date();
    await current.save();
  }

  const season = await Season.create({
    name,
    slug,
    startsAt: new Date(),
    active: true,
  });

  await User.updateMany({}, { $set: { xpSeason: 0 } });
  return season;
}

/* ── Recommendations ───────────────────────────────────────── */

/**
 * Scores upcoming events for a member: tag overlap with their interests and
 * sport background, plus a nudge for types they already attend.
 */
export function scoreRecommendations<
  T extends { tags?: string[]; type?: string; title?: string },
>(events: T[], interests: string[], attendedTypes: string[]): T[] {
  const wanted = new Set(interests.map((i) => i.toLowerCase()));
  const typeCount = new Map<string, number>();
  for (const t of attendedTypes) typeCount.set(t, (typeCount.get(t) ?? 0) + 1);

  return [...events]
    .map((e) => {
      let score = 0;
      for (const tag of e.tags ?? []) if (wanted.has(tag.toLowerCase())) score += 3;
      const title = (e.title ?? "").toLowerCase();
      for (const interest of wanted) if (title.includes(interest)) score += 2;
      score += Math.min(2, typeCount.get(e.type ?? "") ?? 0);
      return { e, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((r) => r.e);
}
