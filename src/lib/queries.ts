import { connectDB, hasDB } from "@/lib/db";
import {
  Announcement,
  Application,
  Attendance,
  Badge,
  ClubEvent,
  Department,
  Match,
  Quiz,
  Registration,
  Season,
  Settings,
  Sponsor,
  Team,
  Tournament,
  User,
  UserBadge,
  XpLedger,
} from "@/models";
import * as demo from "@/lib/demo";
import {
  DEFAULT_LEVELS,
  DEFAULT_XP_RULES,
  DELEGATE,
  isDelegateTrack,
  type MembershipTrack,
} from "@/lib/constants";
import type {
  AdminOverviewVM,
  AnnouncementVM,
  BadgeVM,
  ClubStatsVM,
  DepartmentBoardVM,
  DepartmentVM,
  EventVM,
  LeaderVM,
  LeadershipVM,
  MatchVM,
  QuizVM,
  ScorerVM,
  SeasonVM,
  SettingsVM,
  SponsorVM,
  StandingVM,
  TournamentDetailVM,
  TournamentVM,
} from "@/lib/types";

/** Deep-clone a Mongoose result into plain JSON of the declared shape. */
export function plain<T>(doc: unknown): T {
  return JSON.parse(JSON.stringify(doc)) as T;
}

async function db() {
  if (!hasDB()) return false;
  try {
    await connectDB();
    return true;
  } catch {
    return false;
  }
}

/* ── Settings ──────────────────────────────────────────────── */

export async function getSettings(): Promise<SettingsVM> {
  const fallback: SettingsVM = {
    clubName: "ActiveX",
    tagline: "You didn't QUIT. You paused.",
    applicationsOpen: true,
    currentCycle: "",
    maintenanceMode: false,
    xpRules: { ...DEFAULT_XP_RULES },
    levels: DEFAULT_LEVELS,
  };
  if (!(await db())) return fallback;

  const doc = await Settings.findOne({ key: "global" }).lean();
  if (!doc) return fallback;

  const stored = plain<Partial<SettingsVM>>(doc);
  return {
    ...fallback,
    ...stored,
    levels: stored.levels?.length ? stored.levels : DEFAULT_LEVELS,
    xpRules: { ...DEFAULT_XP_RULES, ...(stored.xpRules ?? {}) },
  };
}

export async function getActiveSeason(): Promise<SeasonVM | null> {
  if (!(await db())) return null;
  const doc = await Season.findOne({ active: true }).lean();
  return doc ? plain<SeasonVM>(doc) : null;
}

/* ── Departments ───────────────────────────────────────────── */

export async function getDepartments(): Promise<DepartmentVM[]> {
  if (!(await db())) return demo.demoDepartments as DepartmentVM[];

  const [depts, counts] = await Promise.all([
    Department.find({ archived: { $ne: true } }).sort({ order: 1 }).lean(),
    User.aggregate([
      { $match: { status: "active", department: { $ne: null } } },
      { $group: { _id: "$department", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count as number]));
  return plain<DepartmentVM[]>(
    depts.map((d) => ({ ...d, memberCount: countMap.get(String(d._id)) ?? 0 })),
  );
}

export async function getDepartmentBoard(): Promise<DepartmentBoardVM[]> {
  if (!(await db())) {
    return demo.demoDepartments.map((d, i) => ({
      ...d,
      head: { name: demo.demoLeaderboard[i].name, avatar: "" },
      coHeads: [
        { name: demo.demoLeaderboard[(i + 3) % 12].name, avatar: "" },
        { name: demo.demoLeaderboard[(i + 6) % 12].name, avatar: "" },
      ],
    })) as DepartmentBoardVM[];
  }

  const [depts, leaders] = await Promise.all([
    Department.find({ archived: { $ne: true } }).sort({ order: 1 }).lean(),
    User.find({ role: { $in: ["head", "co_head"] }, status: "active" })
      .select("name avatar role department")
      .lean(),
  ]);

  return plain<DepartmentBoardVM[]>(
    depts.map((d) => {
      const own = leaders.filter((u) => String(u.department) === String(d._id));
      return {
        ...d,
        memberCount: 0,
        head: own.find((u) => u.role === "head") ?? null,
        coHeads: own.filter((u) => u.role === "co_head"),
      };
    }),
  );
}

export async function getLeadership(): Promise<LeadershipVM> {
  if (!(await db())) {
    return {
      presidents: [{ _id: "p1", name: "Mohammed Essam", avatar: "", role: "president" }],
      vicePresidents: [
        { _id: "v1", name: "Nour El-Sayed", avatar: "", role: "vice_president" },
        { _id: "v2", name: "Omar Khaled", avatar: "", role: "vice_president" },
      ],
    };
  }
  const leaders = await User.find({
    role: { $in: ["president", "vice_president"] },
    status: "active",
  })
    .select("name avatar role username")
    .lean();
  return plain<LeadershipVM>({
    presidents: leaders.filter((u) => u.role === "president"),
    vicePresidents: leaders.filter((u) => u.role === "vice_president"),
  });
}

/* ── Events ────────────────────────────────────────────────── */

export async function getUpcomingEvents(limit = 6): Promise<EventVM[]> {
  if (!(await db())) {
    return demo.demoEvents
      .filter((e) => new Date(e.startsAt) > new Date())
      .slice(0, limit) as EventVM[];
  }

  const events = await ClubEvent.find({
    status: "published",
    startsAt: { $gte: new Date() },
  })
    .sort({ startsAt: 1 })
    .limit(limit)
    .lean();

  return withRegistrationCounts(events);
}

export async function getAllEvents(): Promise<EventVM[]> {
  if (!(await db())) return demo.demoEvents as EventVM[];
  const events = await ClubEvent.find({ status: { $in: ["published", "completed"] } })
    .sort({ startsAt: -1 })
    .limit(200)
    .lean();
  return withRegistrationCounts(events);
}

export async function getEventBySlug(slug: string): Promise<EventVM | null> {
  if (!(await db())) {
    return (demo.demoEvents.find((e) => e.slug === slug) as EventVM | undefined) ?? null;
  }
  const event = await ClubEvent.findOne({ slug }).lean();
  if (!event) return null;
  const [withCount] = await withRegistrationCounts([event]);
  return withCount ?? null;
}

async function withRegistrationCounts(events: unknown[]): Promise<EventVM[]> {
  if (!events.length) return [];
  const rows = events as { _id: unknown }[];
  const ids = rows.map((e) => e._id);
  const counts = await Registration.aggregate([
    { $match: { event: { $in: ids }, status: { $in: ["registered", "attended"] } } },
    { $group: { _id: "$event", count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count as number]));
  return plain<EventVM[]>(
    rows.map((e) => ({ ...e, registeredCount: map.get(String(e._id)) ?? 0 })),
  );
}

/* ── Leaderboard ───────────────────────────────────────────── */

/**
 * The board ranks every active member, delegates included — XP is earned the
 * same way whether or not someone sits in a department. Pass `track: "delegate"`
 * to narrow it to delegates, who have no department to filter on.
 */
export async function getLeaderboard(
  opts: {
    scope?: "season" | "lifetime" | "month";
    department?: string;
    track?: MembershipTrack;
    limit?: number;
  } = {},
): Promise<LeaderVM[]> {
  const { scope = "season", department, track, limit = 50 } = opts;

  if (!(await db())) {
    let rows = [...demo.demoLeaderboard];
    if (track) rows = rows.filter((r) => (r.track ?? "department") === track);
    if (department) rows = rows.filter((r) => r.department === department);
    if (scope === "lifetime") rows.sort((a, b) => b.xpLifetime - a.xpLifetime);
    return rows.slice(0, limit).map((r, i) => ({ ...r, rank: i + 1 })) as LeaderVM[];
  }

  if (scope === "month") {
    const since = new Date();
    since.setDate(1);
    since.setHours(0, 0, 0, 0);
    const rows = await XpLedger.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: "$user", xp: { $sum: "$amount" } } },
      { $sort: { xp: -1 } },
      { $limit: limit },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      // The maintainer's seat is not a club post, so it stays off the board.
      { $match: { "user.status": "active", "user.role": { $ne: "dev" } } },
    ]);
    return plain<LeaderVM[]>(
      rows.map((r, i) => ({
        _id: String(r._id),
        rank: i + 1,
        name: r.user.name,
        username: r.user.username,
        avatar: r.user.avatar,
        track: isDelegateTrack(r.user.membership) ? "delegate" : "department",
        xpSeason: r.xp,
        xpLifetime: r.user.xpLifetime,
        streakWeeks: r.user.streakWeeks,
        attendanceCount: r.user.attendanceCount,
        change: 0,
      })),
    );
  }

  const sortField = scope === "lifetime" ? "xpLifetime" : "xpSeason";
  // Admin Dev is a maintenance seat, not a member — it never ranks.
  const filter: Record<string, unknown> = { status: "active", role: { $ne: "dev" } };
  if (department) filter.department = department;
  // Accounts seeded before the delegate track have no `membership` field, so
  // "department" has to take in the ones where it is missing.
  if (track === "delegate") filter.membership = "delegate";
  else if (track === "department") filter.membership = { $ne: "delegate" };

  const users = await User.find(filter)
    .sort({ [sortField]: -1 })
    .limit(limit)
    .populate("department", "name color")
    .select(
      "name username avatar xpSeason xpLifetime streakWeeks attendanceCount department membership",
    )
    .lean();

  return plain<LeaderVM[]>(
    users.map((u, i) => {
      const dept = u.department as unknown as { name?: string; color?: string } | null;
      const delegate = isDelegateTrack(u.membership);
      return {
        ...u,
        rank: i + 1,
        track: delegate ? "delegate" : "department",
        department: delegate ? null : (dept?.name ?? null),
        departmentColor: delegate ? DELEGATE.color : (dept?.color ?? "#203FD7"),
        change: 0,
      };
    }),
  );
}

/* ── Sponsors ──────────────────────────────────────────────── */

export async function getSponsors(): Promise<SponsorVM[]> {
  if (!(await db())) return demo.demoSponsors as SponsorVM[];
  const rows = await Sponsor.find({ active: true }).sort({ order: 1, createdAt: 1 }).lean();
  return plain<SponsorVM[]>(rows);
}

/* ── Tournaments ───────────────────────────────────────────── */

export async function getTournaments(): Promise<TournamentVM[]> {
  if (!(await db())) return demo.demoTournaments as TournamentVM[];
  const rows = await Tournament.find({ published: true }).sort({ createdAt: -1 }).lean();
  return plain<TournamentVM[]>(rows);
}

export async function getTournamentBySlug(slug: string): Promise<TournamentDetailVM | null> {
  if (!(await db())) {
    const t = demo.demoTournaments.find((x) => x.slug === slug);
    if (!t) return null;
    return {
      tournament: t as TournamentVM,
      teams: demo.demoStandings.map((s, i) => ({
        _id: `team-${i}`,
        name: s.team,
        seed: i + 1,
        color: "#203FD7",
      })),
      matches: demo.demoMatches as unknown as MatchVM[],
      standings: demo.demoStandings as StandingVM[],
      topScorers: demo.demoTopScorers as ScorerVM[],
    };
  }

  const tournament = await Tournament.findOne({ slug }).lean();
  if (!tournament) return null;

  const [teams, matches] = await Promise.all([
    Team.find({ tournament: tournament._id, approved: true }).sort({ seed: 1 }).lean(),
    Match.find({ tournament: tournament._id })
      .populate("homeTeam awayTeam", "name color")
      .populate("mvp", "name username")
      .populate("events.player", "name username")
      .sort({ round: 1, bracketSlot: 1, scheduledAt: 1 })
      .lean(),
  ]);

  return plain<TournamentDetailVM>({
    tournament,
    teams,
    matches,
    standings: computeStandings(tournament, teams, matches),
    topScorers: computeTopScorers(matches),
  });
}

/**
 * Mongoose `.lean()` hands back plain objects with no document type, and the
 * standings maths reads a dozen fields off them. `unknown` would mean casting
 * at every access for no added safety.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDoc = Record<string, any>;

export function computeStandings(
  tournament: AnyDoc,
  teams: AnyDoc[],
  matches: AnyDoc[],
): StandingVM[] {
  const table = new Map<string, AnyDoc>();
  for (const t of teams) {
    table.set(String(t._id), {
      teamId: String(t._id),
      team: t.name,
      color: t.color,
      group: t.group ?? "",
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  }

  for (const m of matches) {
    if (m.status !== "finished" || m.homeScore == null || m.awayScore == null) continue;
    const home = table.get(String(m.homeTeam?._id ?? m.homeTeam ?? ""));
    const away = table.get(String(m.awayTeam?._id ?? m.awayTeam ?? ""));
    if (!home || !away) continue;

    home.played++;
    away.played++;
    home.goalsFor += m.homeScore;
    home.goalsAgainst += m.awayScore;
    away.goalsFor += m.awayScore;
    away.goalsAgainst += m.homeScore;

    if (m.homeScore > m.awayScore) {
      home.won++;
      away.lost++;
      home.points += tournament.pointsWin ?? 3;
      away.points += tournament.pointsLoss ?? 0;
    } else if (m.homeScore < m.awayScore) {
      away.won++;
      home.lost++;
      away.points += tournament.pointsWin ?? 3;
      home.points += tournament.pointsLoss ?? 0;
    } else {
      home.drawn++;
      away.drawn++;
      home.points += tournament.pointsDraw ?? 1;
      away.points += tournament.pointsDraw ?? 1;
    }
  }

  const rows = [...table.values()];
  for (const r of rows) r.goalDifference = r.goalsFor - r.goalsAgainst;

  const order: string[] = tournament.tiebreakers?.length
    ? tournament.tiebreakers
    : ["goal_difference", "goals_for"];

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    for (const key of order) {
      if (key === "goal_difference" && b.goalDifference !== a.goalDifference)
        return b.goalDifference - a.goalDifference;
      if (key === "goals_for" && b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      if (key === "wins" && b.won !== a.won) return b.won - a.won;
    }
    return String(a.team).localeCompare(String(b.team));
  });

  return rows.map((r, i) => ({ ...r, position: i + 1 })) as StandingVM[];
}

export function computeTopScorers(matches: AnyDoc[]): ScorerVM[] {
  const tally = new Map<string, ScorerVM>();

  for (const m of matches) {
    for (const ev of m.events ?? []) {
      if (!ev.player) continue;
      const id = String(ev.player?._id ?? ev.player);
      const name = ev.player?.name ?? "Unknown";
      const teamName =
        String(ev.team) === String(m.homeTeam?._id ?? m.homeTeam)
          ? (m.homeTeam?.name ?? "")
          : (m.awayTeam?.name ?? "");
      const row = tally.get(id) ?? { name, team: teamName, goals: 0, assists: 0 };
      if (ev.type === "goal") row.goals++;
      if (ev.type === "assist") row.assists++;
      tally.set(id, row);
    }
  }

  return [...tally.values()]
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists)
    .slice(0, 10);
}

/* ── Announcements ─────────────────────────────────────────── */

export async function getAnnouncements(
  departmentId?: string | null,
  limit = 10,
): Promise<AnnouncementVM[]> {
  if (!(await db())) return demo.demoAnnouncements.slice(0, limit) as AnnouncementVM[];

  const now = new Date();
  const conditions: Record<string, unknown>[] = [
    { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
  ];

  const audience: Record<string, unknown>[] = [{ audience: "club" }];
  if (departmentId) audience.push({ audience: "departments", departments: departmentId });
  conditions.push({ $or: audience });

  const rows = await Announcement.find({ publishAt: { $lte: now }, $and: conditions })
    .sort({ pinned: -1, publishAt: -1 })
    .limit(limit)
    .populate("author", "name avatar")
    .populate("departments", "name color")
    .lean();

  return plain<AnnouncementVM[]>(rows);
}

/* ── Trivia ────────────────────────────────────────────────── */

export async function getOpenQuizzes(): Promise<QuizVM[]> {
  if (!(await db())) return demo.demoQuizzes as QuizVM[];
  const now = new Date();
  const rows = await Quiz.find({
    status: { $in: ["scheduled", "open", "closed", "published"] },
    closesAt: { $gte: new Date(now.getTime() - 30 * 86400000) },
  })
    .sort({ opensAt: -1 })
    .limit(20)
    .select("-questions.correctIndex -questions.correctText")
    .lean();

  return plain<QuizVM[]>(
    rows.map((q) => ({ ...q, questionCount: q.questions?.length ?? 0 })),
  );
}

/* ── Stats ─────────────────────────────────────────────────── */

export async function getClubStats(): Promise<ClubStatsVM> {
  if (!(await db())) return demo.demoClubStats;

  const [members, events, tournaments, departments, volunteerAgg, xpAgg] = await Promise.all([
    User.countDocuments({ status: "active" }),
    ClubEvent.countDocuments({ status: { $in: ["published", "completed"] } }),
    Tournament.countDocuments({ published: true }),
    Department.countDocuments({ archived: { $ne: true } }),
    Attendance.aggregate([{ $group: { _id: null, hours: { $sum: "$volunteerHours" } } }]),
    XpLedger.aggregate([
      { $match: { amount: { $gt: 0 } } },
      { $group: { _id: null, xp: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    members,
    eventsThisSeason: events,
    tournaments,
    departments,
    volunteerHours: volunteerAgg[0]?.hours ?? 0,
    xpAwarded: xpAgg[0]?.xp ?? 0,
  };
}

/* ── Badges ────────────────────────────────────────────────── */

export async function getBadgesWithHolders(): Promise<BadgeVM[]> {
  if (!(await db())) return demo.demoBadges as BadgeVM[];
  const [badges, counts] = await Promise.all([
    Badge.find().sort({ order: 1 }).lean(),
    UserBadge.aggregate([{ $group: { _id: "$badge", count: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count as number]));
  return plain<BadgeVM[]>(badges.map((b) => ({ ...b, holders: map.get(String(b._id)) ?? 0 })));
}

/* ── Admin overview ────────────────────────────────────────── */

export async function getAdminOverview(): Promise<AdminOverviewVM> {
  if (!(await db())) {
    return {
      members: demo.demoClubStats.members,
      pendingApplications: 14,
      upcomingEvents: demo.demoEvents.filter((e) => new Date(e.startsAt) > new Date()).length,
      attendanceRate: 72,
      activeStreaks: 96,
      attendanceTrend: demo.demoAttendanceTrend,
      departments: demo.demoDepartments.map((d, i) => ({
        ...d,
        attendanceRate: 78 - i * 6,
        lastAnnouncementAt: new Date(Date.now() - (i + 1) * 3 * 86400000).toISOString(),
      })) as AdminOverviewVM["departments"],
    };
  }

  const now = new Date();
  const [members, pendingApplications, upcomingEvents, activeStreaks, depts] = await Promise.all([
    User.countDocuments({ status: "active" }),
    Application.countDocuments({ decision: "pending" }),
    ClubEvent.countDocuments({ status: "published", startsAt: { $gte: now } }),
    User.countDocuments({ status: "active", streakWeeks: { $gte: 1 } }),
    getDepartments(),
  ]);

  const since = new Date(now.getTime() - 56 * 86400000);
  const pastEvents = await ClubEvent.find({
    startsAt: { $gte: since, $lte: now },
    status: { $in: ["published", "completed"] },
  })
    .select("_id")
    .lean();

  const eventIds = pastEvents.map((e) => e._id);
  const [regCount, attCount] = await Promise.all([
    Registration.countDocuments({ event: { $in: eventIds }, status: { $ne: "cancelled" } }),
    Attendance.countDocuments({ event: { $in: eventIds } }),
  ]);

  /*
   * When each department last had something to say. The action queue calls a
   * department "quiet" off this, so without it every department reads as
   * silent however much it has posted.
   */
  const lastPosts = await Announcement.aggregate<{ _id: unknown; last: Date }>([
    { $match: { audience: "departments", publishAt: { $lte: now } } },
    { $unwind: "$departments" },
    { $group: { _id: "$departments", last: { $max: "$publishAt" } } },
  ]);
  const lastPostMap = new Map(lastPosts.map((a) => [String(a._id), a.last]));

  return {
    members,
    pendingApplications,
    upcomingEvents,
    attendanceRate: regCount ? Math.round((attCount / regCount) * 100) : 0,
    activeStreaks,
    attendanceTrend: demo.demoAttendanceTrend,
    departments: depts.map((d) => ({
      ...d,
      lastAnnouncementAt: lastPostMap.get(String(d._id))?.toISOString() ?? null,
    })),
  };
}
