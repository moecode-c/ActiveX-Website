import { connectDB, hasDB } from "@/lib/db";
import {
  Announcement,
  Application,
  Attendance,
  AuditLog,
  ClubEvent,
  Department,
  Quiz,
  Registration,
  Sponsor,
  Tournament,
  User,
  XpLedger,
} from "@/models";
import * as demo from "@/lib/demo";
import { plain } from "@/lib/queries";
import { DELEGATE, isDelegateTrack, type MembershipTrack } from "@/lib/constants";
import type { AnnouncementVM, EventVM, QuizVM, TournamentVM } from "@/lib/types";

async function db() {
  if (!hasDB()) return false;
  try {
    await connectDB();
    return true;
  } catch {
    return false;
  }
}

/* ── Applications ──────────────────────────────────────────── */

export interface ApplicationRowVM {
  _id: string;
  reference: string;
  name: string;
  email: string;
  studentId: string;
  phone: string;
  faculty: string;
  major: string;
  academicYear: string;
  gender: string;
  choice1: string | null;
  choice2: string | null;
  choice3: string | null;
  openToOther: boolean;
  /** They said they'd join without a department rather than not at all. */
  openToDelegate: boolean;
  sportBackground: {
    hasPracticed: boolean;
    sports: string[];
    yearsExperience: number;
    level: string;
    stillPracticing: boolean;
    achievements: string;
    interestedIn: string[];
  };
  previousExperience: string;
  skills: string[];
  portfolioUrl: string;
  cvUrl: string;
  hoursPerWeek: number;
  availability: string[];
  whyActiveX: string;
  whyDepartment: string;
  heardFrom: string;
  stage: string;
  decision: string;
  decisionReason: string;
  reviewer: string | null;
  interviewAt: string | null;
  interviewNotes: string;
  scoreCommunication: number;
  scoreCommitment: number;
  scoreSkills: number;
  scoreCultureFit: number;
  overallRating: number;
  assignedDepartment: string | null;
  /** Which track they were accepted onto. Null until a decision is made. */
  acceptedAs: MembershipTrack | null;
  tags: string[];
  comments: { _id?: string; body: string; createdAt: string; author?: { name: string } | string }[];
  createdAt: string;
}

export async function getApplications(): Promise<ApplicationRowVM[]> {
  if (!(await db())) return demo.demoApplications as unknown as ApplicationRowVM[];
  const rows = await Application.find()
    .sort({ createdAt: -1 })
    .populate("comments.author", "name")
    .limit(500)
    .lean();
  return plain<ApplicationRowVM[]>(
    rows.map((a) => {
      const scores = [
        a.scoreCommunication,
        a.scoreCommitment,
        a.scoreSkills,
        a.scoreCultureFit,
      ].filter((n) => (n ?? 0) > 0);
      return {
        ...a,
        overallRating: scores.length
          ? Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10
          : 0,
      };
    }),
  );
}

export async function getApplicationFunnel() {
  if (!(await db())) {
    return { total: 12, interviewed: 3, accepted: 2, rejected: 2, pending: 8 };
  }
  const [total, interviewed, accepted, rejected, pending] = await Promise.all([
    Application.countDocuments(),
    Application.countDocuments({ stage: "interviewed" }),
    Application.countDocuments({ decision: "accepted" }),
    Application.countDocuments({ decision: "rejected" }),
    Application.countDocuments({ decision: "pending" }),
  ]);
  return { total, interviewed, accepted, rejected, pending };
}

/* ── Members ───────────────────────────────────────────────── */

export interface MemberRowVM {
  _id: string;
  name: string;
  username: string;
  email: string;
  avatar?: string;
  role: string;
  /** "delegate" members belong to the club without a department. */
  membership: MembershipTrack;
  department: string | null;
  departmentName: string | null;
  departmentColor?: string;
  status: string;
  studentId: string;
  phone: string;
  xpLifetime: number;
  xpSeason: number;
  streakWeeks: number;
  attendanceCount: number;
  volunteerHours: number;
  joinedAt: string;
  qrCode: string;
}

export async function getMembers(): Promise<MemberRowVM[]> {
  if (!(await db())) return demo.demoMembers as unknown as MemberRowVM[];
  const rows = await User.find({ status: { $ne: "applicant" } })
    .sort({ xpSeason: -1 })
    .populate("department", "name color")
    .limit(1000)
    .lean();

  return plain<MemberRowVM[]>(
    rows.map((u) => {
      const dept = u.department as unknown as { _id?: unknown; name?: string; color?: string } | null;
      const delegate = isDelegateTrack(u.membership);
      return {
        ...u,
        membership: delegate ? "delegate" : "department",
        department: delegate || !dept?._id ? null : String(dept._id),
        departmentName: delegate ? null : (dept?.name ?? null),
        departmentColor: delegate ? DELEGATE.color : (dept?.color ?? "#6B7490"),
      };
    }),
  );
}

export async function getMemberById(id: string) {
  if (!(await db())) {
    return demo.demoMembers.find((m) => m._id === id) ?? null;
  }
  const user = await User.findById(id).populate("department", "name color").lean();
  if (!user) return null;

  const [ledger, attendance] = await Promise.all([
    XpLedger.find({ user: id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("awardedBy", "name")
      .lean(),
    Attendance.find({ user: id })
      .sort({ checkedInAt: -1 })
      .limit(100)
      .populate("event", "title slug startsAt type")
      .lean(),
  ]);

  return plain<Record<string, unknown>>({ ...user, ledger, attendance });
}

/* ── Events ────────────────────────────────────────────────── */

export async function getAdminEvents(): Promise<EventVM[]> {
  if (!(await db())) return demo.demoEvents as EventVM[];
  const events = await ClubEvent.find().sort({ startsAt: -1 }).limit(300).lean();
  const ids = events.map((e) => e._id);
  const [regs, atts] = await Promise.all([
    Registration.aggregate([
      { $match: { event: { $in: ids }, status: { $ne: "cancelled" } } },
      { $group: { _id: "$event", count: { $sum: 1 } } },
    ]),
    Attendance.aggregate([
      { $match: { event: { $in: ids } } },
      { $group: { _id: "$event", count: { $sum: 1 } } },
    ]),
  ]);
  const regMap = new Map(regs.map((r) => [String(r._id), r.count as number]));
  const attMap = new Map(atts.map((r) => [String(r._id), r.count as number]));

  return plain<EventVM[]>(
    events.map((e) => ({
      ...e,
      registeredCount: regMap.get(String(e._id)) ?? 0,
      attendedCount: attMap.get(String(e._id)) ?? 0,
    })),
  );
}

export async function getEventRoster(eventId: string) {
  if (!(await db())) {
    return {
      event: demo.demoEvents[0],
      registrations: demo.demoMembers.slice(0, 10).map((m, i) => ({
        _id: `reg-${i}`,
        user: { _id: m._id, name: m.name, avatar: "", username: m.username, qrCode: m.qrCode },
        status: i < 6 ? "attended" : "registered",
      })),
      attendance: demo.demoMembers.slice(0, 6).map((m, i) => ({
        _id: `att-${i}`,
        user: { _id: m._id, name: m.name },
        checkedInAt: new Date().toISOString(),
        method: "qr_member",
        late: i === 5,
      })),
    };
  }

  const [event, registrations, attendance] = await Promise.all([
    ClubEvent.findById(eventId).lean(),
    Registration.find({ event: eventId, status: { $ne: "cancelled" } })
      .populate("user", "name username avatar qrCode")
      .sort({ registeredAt: 1 })
      .lean(),
    Attendance.find({ event: eventId })
      .populate("user", "name username avatar")
      .sort({ checkedInAt: -1 })
      .lean(),
  ]);

  return plain<Record<string, unknown>>({ event, registrations, attendance });
}

/* ── Announcements ─────────────────────────────────────────── */

export async function getAdminAnnouncements(): Promise<AnnouncementVM[]> {
  if (!(await db())) return demo.demoAnnouncements as AnnouncementVM[];
  const rows = await Announcement.find()
    .sort({ pinned: -1, publishAt: -1 })
    .limit(200)
    .populate("author", "name avatar")
    .populate("departments", "name color")
    .lean();
  return plain<AnnouncementVM[]>(rows);
}

/* ── Tournaments ───────────────────────────────────────────── */

export async function getAdminTournaments(): Promise<TournamentVM[]> {
  if (!(await db())) return demo.demoTournaments as TournamentVM[];
  const rows = await Tournament.find().sort({ createdAt: -1 }).lean();
  return plain<TournamentVM[]>(rows);
}

/* ── Trivia ────────────────────────────────────────────────── */

export async function getAdminQuizzes(): Promise<QuizVM[]> {
  if (!(await db())) return demo.demoQuizzes as QuizVM[];
  const rows = await Quiz.find().sort({ opensAt: -1 }).limit(100).lean();
  return plain<QuizVM[]>(
    rows.map((q) => ({ ...q, questionCount: q.questions?.length ?? 0 })),
  );
}

/* ── Sponsors ──────────────────────────────────────────────── */

export async function getAdminSponsors() {
  if (!(await db())) return demo.demoSponsors;
  return plain<Record<string, unknown>[]>(
    await Sponsor.find().sort({ order: 1, createdAt: 1 }).lean(),
  );
}

/* ── Audit ─────────────────────────────────────────────────── */

export interface AuditRowVM {
  _id?: string;
  action: string;
  actorName: string;
  summary: string;
  entityType?: string;
  createdAt: string;
}

export async function getAuditLog(limit = 200): Promise<AuditRowVM[]> {
  if (!(await db())) return demo.demoAuditLog as AuditRowVM[];
  return plain<AuditRowVM[]>(await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean());
}

/* ── Analytics ─────────────────────────────────────────────── */

export async function getAnalytics() {
  const departments = await (async () => {
    if (!(await db())) return demo.demoDepartments;
    const [depts, counts] = await Promise.all([
      Department.find({ archived: { $ne: true } }).sort({ order: 1 }).lean(),
      User.aggregate([
        { $match: { status: "active", department: { $ne: null } } },
        { $group: { _id: "$department", count: { $sum: 1 } } },
      ]),
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.count as number]));
    return plain<{ _id: string; name: string; color: string; memberCount: number }[]>(
      depts.map((d) => ({ ...d, memberCount: map.get(String(d._id)) ?? 0 })),
    );
  })();

  if (!(await db())) {
    return {
      departments,
      attendanceTrend: demo.demoAttendanceTrend,
      xpSeries: demo.demoActivitySeries.map((d) => ({ week: d.week, xp: d.xp })),
      eventPopularity: demo.demoEvents.map((e) => ({
        name: e.title.slice(0, 18),
        value: e.registeredCount,
        color: "#203FD7",
      })),
      funnel: { total: 12, interviewed: 3, accepted: 2, rejected: 2, pending: 8 },
      retention: { active: 284, dormant: 41 },
    };
  }

  const [funnel, active, dormant, ledger] = await Promise.all([
    getApplicationFunnel(),
    User.countDocuments({ status: "active", streakWeeks: { $gte: 1 } }),
    User.countDocuments({ status: "active", streakWeeks: 0 }),
    XpLedger.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 180 * 86400000) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%U", date: "$createdAt" } },
          xp: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const events = await ClubEvent.find({ status: { $in: ["published", "completed"] } })
    .sort({ startsAt: -1 })
    .limit(10)
    .select("title")
    .lean();
  const popularity = await Registration.aggregate([
    { $match: { event: { $in: events.map((e) => e._id) } } },
    { $group: { _id: "$event", count: { $sum: 1 } } },
  ]);
  const popMap = new Map(popularity.map((p) => [String(p._id), p.count as number]));

  return {
    departments,
    attendanceTrend: demo.demoAttendanceTrend,
    xpSeries: ledger.map((l) => ({ week: String(l._id).split("-")[1], xp: l.xp as number })),
    eventPopularity: events.map((e) => ({
      name: e.title.slice(0, 18),
      value: popMap.get(String(e._id)) ?? 0,
      color: "#203FD7",
    })),
    funnel,
    retention: { active, dormant },
  };
}
