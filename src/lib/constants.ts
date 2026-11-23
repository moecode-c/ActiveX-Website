/* ──────────────────────────────────────────────────────────────
   ActiveX — domain constants
   Roles are MUTUALLY EXCLUSIVE: one person holds exactly one role.
   ────────────────────────────────────────────────────────────── */

export const ROLES = ["dev", "president", "vice_president", "head", "co_head", "member"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  dev: "Admin Dev",
  president: "President",
  vice_president: "Vice President",
  head: "Head",
  co_head: "Co-Head",
  member: "Member",
};

/** Higher number = more authority. Used for "down to Co-Head" checks. */
export const ROLE_RANK: Record<Role, number> = {
  member: 0,
  co_head: 1,
  head: 2,
  vice_president: 3,
  president: 4,
  // The maintainer's own seat. It sits above the President on purpose: the
  // site has to be fixable without borrowing the President's account.
  dev: 99,
};

export const ROLE_COLOR: Record<Role, string> = {
  dev: "bg-ax-ink text-ax-yellow",
  president: "bg-ax-yellow text-ax-ink",
  vice_president: "bg-ax-blue text-white",
  head: "bg-ax-blue-400 text-white",
  co_head: "bg-ax-blue-100 text-ax-blue-700",
  member: "bg-ax-slate-100 text-ax-ink",
};

/** Roles that belong to a department (dev / president / VP are club-wide). */
export const DEPARTMENT_ROLES: Role[] = ["head", "co_head", "member"];

/** Roles that hold no department: they answer to the whole club, or to no one. */
export const CLUB_WIDE_ROLES: Role[] = ["dev", "president", "vice_president"];

/** The maintainer's role — every permission, and nobody else can touch it. */
export function isDev(role: string | null | undefined): boolean {
  return role === "dev";
}

/** Club-wide roles hold no department, so nothing should ask them for one. */
export function isClubWide(role: string | null | undefined): boolean {
  return CLUB_WIDE_ROLES.includes(role as Role);
}

/**
 * Whether `actor` is allowed to act on an account holding `target`.
 *
 * The only rule beyond permissions: an Admin Dev account is off limits to
 * everyone but another Admin Dev — including the President. Without this the
 * role would sit above the President in name only, since any VP could suspend
 * it or reset its password.
 */
export function canActOnRole(actor: Role, target: string | null | undefined): boolean {
  return isDev(target) ? isDev(actor) : true;
}

/* ── Departments ──────────────────────────────────────────────── */

export const DEPARTMENTS = [
  { slug: "hr", name: "HR", color: "#2F8FD8", icon: "Users" },
  { slug: "pr", name: "PR", color: "#7C5CD6", icon: "Megaphone" },
  { slug: "media-design", name: "Media & Design", color: "#E07B39", icon: "Camera" },
  { slug: "coordination-events", name: "Coordination & Events", color: "#4C9F70", icon: "CalendarDays" },
] as const;

export type DepartmentSlug = (typeof DEPARTMENTS)[number]["slug"];

/* ── Membership tracks ────────────────────────────────────────
   How someone belongs to the club. Most members sit inside a department;
   delegates are accepted into the club without one. A delegate is a full
   member everywhere it counts — they log in, check in, earn XP and rank on
   the leaderboard — they simply carry no departmental workload. */

export const MEMBERSHIP_TRACKS = ["department", "delegate"] as const;
export type MembershipTrack = (typeof MEMBERSHIP_TRACKS)[number];

export const MEMBERSHIP_TRACK_LABEL: Record<MembershipTrack, string> = {
  department: "Department member",
  delegate: "Delegate",
};

/** The delegate track described the way a department is, so the two can sit
 *  side by side in filters, chips and counts without special-casing. */
export const DELEGATE = {
  track: "delegate" as const,
  /** Plural — it labels a group, like a department name does. */
  name: "Delegates",
  singular: "Delegate",
  color: "#2BA6A0",
  icon: "Ticket",
  description:
    "Accepted into ActiveX without a department. Delegates train, compete, attend and earn XP like anyone else.",
};

/** Members on this track hold no department, and nothing should ask them for one. */
export function isDelegateTrack(track: string | null | undefined): boolean {
  return track === "delegate";
}

/**
 * Whether a role has to sit inside a department. Delegates are members with
 * no department, so the department requirement follows the track, not the role
 * alone: president and VP are club-wide, delegates are department-less.
 */
export function requiresDepartment(role: Role, track: MembershipTrack = "department"): boolean {
  if (isDelegateTrack(track)) return false;
  return DEPARTMENT_ROLES.includes(role);
}

/** Leadership and department roles are only open to the department track. */
export function trackAllowsRole(track: MembershipTrack, role: Role): boolean {
  return isDelegateTrack(track) ? role === "member" : true;
}

/* ── Permissions ──────────────────────────────────────────────── */

export const PERMISSIONS = [
  // Operational — everyone down to Co-Head
  "applications.view",
  "applications.decide",
  "events.manage",
  "events.media",
  "attendance.scan",
  "announcements.manage",
  "xp.award",
  "tournaments.manage",
  "trivia.manage",
  "sponsors.manage",
  "magazine.manage",
  "analytics.view",
  "members.view",
  // Restricted — leadership only
  "roles.assign_vp",
  "roles.assign_head",
  "departments.manage",
  "members.move",
  "members.suspend",
  "members.reset_password",
  "audit.view",
  "xp.rules",
  "badges.manage",
  "seasons.manage",
  "settings.manage",
  // Admin Dev only — see ROLE_PERMISSIONS below.
  "accounts.edit_any",
  "roles.assign_dev",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const OPERATIONAL: Permission[] = [
  "applications.view",
  "applications.decide",
  "events.manage",
  "events.media",
  "attendance.scan",
  "announcements.manage",
  "xp.award",
  "tournaments.manage",
  "trivia.manage",
  "sponsors.manage",
  // Write, design and publish issues. Every board member, Co-Head up.
  "magazine.manage",
  "analytics.view",
  "members.view",
];

const VP_EXTRA: Permission[] = [
  "roles.assign_head",
  "departments.manage",
  "members.move",
  "members.suspend",
  "members.reset_password",
  "audit.view",
  // What a badge is for is a club-wide call, so it stops at the two of them.
  // Awarding one ("xp.award") stays open to every head.
  "badges.manage",
];

const PRESIDENT_EXTRA: Permission[] = [
  "roles.assign_vp",
  "xp.rules",
  "seasons.manage",
  "settings.manage",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  member: [],
  co_head: [...OPERATIONAL],
  head: [...OPERATIONAL],
  vice_president: [...OPERATIONAL, ...VP_EXTRA],
  president: [...OPERATIONAL, ...VP_EXTRA, ...PRESIDENT_EXTRA],
  // Everything the President holds, plus the two that are the dev's alone:
  // editing any account (the President's included) and handing out this role.
  // Spread from PERMISSIONS so a permission added later is covered by default.
  dev: [...PERMISSIONS],
};

export function roleHas(role: Role, permission: Permission): boolean {
  // Short-circuit rather than read the table: the dev seat is meant to clear
  // every gate in the app, now and after the next permission is added.
  if (isDev(role)) return true;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/** Anyone Co-Head and above can see the admin dashboard. */
export function isBoard(role: Role) {
  return ROLE_RANK[role] >= ROLE_RANK.co_head;
}

export function isLeadership(role: Role) {
  return ROLE_RANK[role] >= ROLE_RANK.vice_president;
}

/** Which permission it takes to hand out a given role. */
export function assignPermissionFor(role: Role): Permission {
  if (isDev(role)) return "roles.assign_dev";
  if (role === "president" || role === "vice_president") return "roles.assign_vp";
  return "roles.assign_head";
}

/**
 * Whether `actor` may hand out `role`. The pickers filter on this and the
 * actions check it again, so a seat is never offered and then refused — a
 * Vice President cannot name a President, their own account included.
 */
export function canAssignRole(actor: Role, role: Role): boolean {
  return roleHas(actor, assignPermissionFor(role));
}

/* ── Levels ───────────────────────────────────────────────────── */

export interface LevelDef {
  key: string;
  name: string;
  minXp: number;
  color: string;
}

export const DEFAULT_LEVELS: LevelDef[] = [
  { key: "rookie", name: "Rookie", minXp: 0, color: "#9AA3B8" },
  { key: "starter", name: "Starter", minXp: 500, color: "#4C9F70" },
  { key: "regular", name: "Regular", minXp: 1500, color: "#2F8FD8" },
  { key: "veteran", name: "Veteran", minXp: 3500, color: "#7C5CD6" },
  { key: "captain", name: "Captain", minXp: 7000, color: "#E07B39" },
  { key: "elite", name: "Elite", minXp: 12000, color: "#FED501" },
  { key: "legend", name: "Legend", minXp: 20000, color: "#FF4D6D" },
];

export function levelFor(xp: number, levels: LevelDef[] = DEFAULT_LEVELS) {
  const sorted = [...levels].sort((a, b) => a.minXp - b.minXp);
  let current = sorted[0];
  let index = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (xp >= sorted[i].minXp) {
      current = sorted[i];
      index = i;
    }
  }
  const next = sorted[index + 1] ?? null;
  const span = next ? next.minXp - current.minXp : 1;
  const into = xp - current.minXp;
  return {
    level: current,
    index,
    next,
    progress: next ? Math.min(100, Math.round((into / span) * 100)) : 100,
    xpIntoLevel: into,
    xpToNext: next ? Math.max(0, next.minXp - xp) : 0,
  };
}

/* ── XP rules ─────────────────────────────────────────────────── */

export const XP_RULE_KEYS = [
  "attend_session",
  "attend_event",
  "volunteer_hour",
  "match_win",
  "streak_week",
  "referral",
  "mvp_vote",
  "trivia_participate",
  "trivia_win",
] as const;

export type XpRuleKey = (typeof XP_RULE_KEYS)[number];

export const DEFAULT_XP_RULES: Record<XpRuleKey, number> = {
  attend_session: 50,
  attend_event: 100,
  volunteer_hour: 75,
  match_win: 150,
  streak_week: 50,
  referral: 200,
  mvp_vote: 20,
  trivia_participate: 50,
  trivia_win: 300,
};

export const XP_RULE_LABEL: Record<XpRuleKey, string> = {
  attend_session: "Attend a session",
  attend_event: "Attend an event",
  volunteer_hour: "Volunteer (per hour)",
  match_win: "Win a match",
  streak_week: "Maintain a weekly streak",
  referral: "Referral who joins",
  mvp_vote: "MVP vote received",
  trivia_participate: "Trivia participation",
  trivia_win: "Trivia night win",
};

/* ── Badges ───────────────────────────────────────────────────
   The set below is what the seed ships with. The President and Vice
   President can add to it, edit it and remove from it in the admin, so
   treat these as the opening line-up rather than the whole catalogue. */

export const RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

export const RARITY_COLOR: Record<Rarity, string> = {
  common: "#9AA3B8",
  rare: "#2F8FD8",
  epic: "#7C5CD6",
  legendary: "#FED501",
};

/**
 * What a badge condition can be measured against: exactly the keys
 * computeMetrics() returns. A condition on anything else would never fire, so
 * the editor offers only these — and the two nothing measures yet say so
 * rather than looking like a working trigger.
 */
export const BADGE_METRICS = [
  { key: "attendance_count", label: "Check-ins" },
  { key: "volunteer_hours", label: "Volunteer hours" },
  { key: "streak_weeks", label: "Streak weeks — best run" },
  { key: "team_events", label: "Training and match sessions" },
  { key: "late_sessions", label: "Sessions starting after 8 PM" },
  { key: "comebacks", label: "Comebacks — a 30-day gap, then back" },
  { key: "trivia_wins", label: "Trivia nights scored" },
  { key: "tournament_wins", label: "Named match MVP — 0 or 1" },
  { key: "first_checkins", label: "First to check in — not measured yet" },
  { key: "perfect_months", label: "Perfect months — not measured yet" },
] as const;

export type BadgeMetric = (typeof BADGE_METRICS)[number]["key"];

export interface BadgeDef {
  slug: string;
  name: string;
  description: string;
  icon: string;
  rarity: Rarity;
  /** null = manual award only */
  condition: { metric: string; gte: number } | null;
}

export const BADGES: BadgeDef[] = [
  {
    slug: "new-recruit",
    name: "New Recruit",
    description: "Welcome to ActiveX. Your application was accepted.",
    icon: "Sparkles",
    rarity: "common",
    condition: null,
  },
  {
    slug: "founding-member",
    name: "Founding Member",
    description: "One of the first 100 members of ActiveX.",
    icon: "Crown",
    rarity: "legendary",
    condition: null,
  },
  {
    slug: "early-bird",
    name: "Early Bird",
    description: "First to check in at 5 different events.",
    icon: "Sunrise",
    rarity: "rare",
    condition: { metric: "first_checkins", gte: 5 },
  },
  {
    slug: "team-player",
    name: "Team Player",
    description: "Took part in 5 team events.",
    icon: "Users",
    rarity: "common",
    condition: { metric: "team_events", gte: 5 },
  },
  {
    slug: "event-champion",
    name: "Event Champion",
    description: "Won an ActiveX tournament.",
    icon: "Trophy",
    rarity: "epic",
    condition: { metric: "tournament_wins", gte: 1 },
  },
  {
    slug: "iron-streak",
    name: "Iron Streak",
    description: "Held an 8-week participation streak.",
    icon: "Flame",
    rarity: "epic",
    condition: { metric: "streak_weeks", gte: 8 },
  },
  {
    slug: "night-owl",
    name: "Night Owl",
    description: "Attended 10 sessions starting after 8 PM.",
    icon: "Moon",
    rarity: "rare",
    condition: { metric: "late_sessions", gte: 10 },
  },
  {
    slug: "comeback-kid",
    name: "Comeback Kid",
    description: "You didn't quit. You paused. Then you lined up again.",
    icon: "RotateCcw",
    rarity: "epic",
    condition: { metric: "comebacks", gte: 1 },
  },
  {
    slug: "volunteer-hero",
    name: "Volunteer Hero",
    description: "Logged 20 volunteering hours.",
    icon: "HeartHandshake",
    rarity: "epic",
    condition: { metric: "volunteer_hours", gte: 20 },
  },
  {
    slug: "perfect-month",
    name: "Perfect Month",
    description: "Attended every event you registered for in a calendar month.",
    icon: "CalendarCheck",
    rarity: "rare",
    condition: { metric: "perfect_months", gte: 1 },
  },
  {
    slug: "trivia-master",
    name: "Trivia Master",
    description: "Topped the leaderboard on a trivia night.",
    icon: "Brain",
    rarity: "epic",
    condition: { metric: "trivia_wins", gte: 1 },
  },
  {
    slug: "century-club",
    name: "Century Club",
    description: "Checked in to 100 ActiveX activities.",
    icon: "Medal",
    rarity: "legendary",
    condition: { metric: "attendance_count", gte: 100 },
  },
];

/* ── Events ───────────────────────────────────────────────────── */

export const EVENT_TYPES = [
  { key: "training", label: "Training", color: "#2F8FD8" },
  { key: "match", label: "Match", color: "#FF4D6D" },
  { key: "social", label: "Social", color: "#E07B39" },
  { key: "workshop", label: "Workshop", color: "#7C5CD6" },
  { key: "volunteering", label: "Volunteering", color: "#4C9F70" },
  { key: "meeting", label: "Meeting", color: "#6B7490" },
] as const;

export type EventType = (typeof EVENT_TYPES)[number]["key"];

export const EVENT_STATUSES = ["draft", "published", "cancelled", "completed"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const REGISTRATION_STATUSES = [
  "registered",
  "waitlisted",
  "attended",
  "no_show",
  "cancelled",
] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

/* ── Applications ─────────────────────────────────────────────── */

export const APPLICATION_STAGES = [
  "new",
  "under_review",
  "interview_scheduled",
  "interviewed",
] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const APPLICATION_STAGE_LABEL: Record<ApplicationStage, string> = {
  new: "New",
  under_review: "Under Review",
  interview_scheduled: "Interview Scheduled",
  interviewed: "Interviewed",
};

export const APPLICATION_DECISIONS = ["pending", "accepted", "rejected"] as const;
export type ApplicationDecision = (typeof APPLICATION_DECISIONS)[number];

export const SPORTS = [
  "Volleyball",
  "Basketball",
  "Football",
  "Martial Arts",
  "Hyrox",
  "Gym",
  "Ping Pong",
  "Tennis",
  "Padel",
] as const;

export const SPORT_LEVELS = [
  { key: "casual", label: "Casual / for fun" },
  { key: "school", label: "School team" },
  { key: "club", label: "Club team" },
  { key: "competitive", label: "Competitive / National" },
] as const;

export const SKILLS = [
  "Photography",
  "Videography",
  "Video editing",
  "Graphic design",
  "Social media",
  "Copywriting",
  "Public speaking",
  "Event logistics",
  "Sponsorship / sales",
  "Excel / data",
  "Leadership",
  "Web / tech",
] as const;

export const FACULTIES = [
  "Engineering",
  "Business Administration",
  "Computer Science",
  "Pharmacy",
  "Dentistry",
  "Mass Communication",
  "Alsun (Languages)",
  "Oral & Dental Medicine",
  "Other",
] as const;

export const ACADEMIC_YEARS = ["Freshman", "Sophomore", "Junior", "Senior", "Graduate"] as const;

export const HEARD_FROM = [
  "Friend",
  "Instagram",
  "Facebook",
  "Club booth on campus",
  "University email",
  "Professor / staff",
  "Other",
] as const;

/* ── Tournaments ──────────────────────────────────────────────── */

export const TOURNAMENT_FORMATS = [
  { key: "knockout", label: "Single knockout" },
  { key: "double_elim", label: "Double elimination" },
  { key: "league", label: "Round-robin league" },
  { key: "groups_knockout", label: "Groups then knockout" },
] as const;

export type TournamentFormat = (typeof TOURNAMENT_FORMATS)[number]["key"];

export const MATCH_STATUSES = [
  "scheduled",
  "in_progress",
  "finished",
  "postponed",
  "cancelled",
] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export const TIEBREAKERS = [
  { key: "goal_difference", label: "Goal difference" },
  { key: "goals_for", label: "Goals scored" },
  { key: "head_to_head", label: "Head to head" },
  { key: "wins", label: "Number of wins" },
] as const;

/* ── Trivia ───────────────────────────────────────────────────── */

export const QUESTION_TYPES = ["multiple_choice", "true_false", "image", "short_text"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUIZ_STATUSES = ["draft", "scheduled", "open", "closed", "published"] as const;
export type QuizStatus = (typeof QUIZ_STATUSES)[number];

export const TRIVIA_CATEGORIES = [
  "Club History",
  "Football",
  "Basketball",
  "Olympics",
  "General Sports",
  "MIU",
  "General Knowledge",
] as const;

/* ── Sponsors ─────────────────────────────────────────────────── */

export const SPONSOR_TIERS = [
  { key: "title", label: "Title Partner", weight: 4 },
  { key: "gold", label: "Gold", weight: 3 },
  { key: "silver", label: "Silver", weight: 2 },
  { key: "community", label: "Community", weight: 1 },
] as const;

export type SponsorTier = (typeof SPONSOR_TIERS)[number]["key"];

/* ── Streaks ──────────────────────────────────────────────────── */

export const STREAK_MILESTONES = [
  { weeks: 4, multiplier: 1.2, label: "On a roll" },
  { weeks: 8, multiplier: 1.4, label: "Iron Streak" },
  { weeks: 12, multiplier: 1.6, label: "Unstoppable" },
  { weeks: 16, multiplier: 2.0, label: "Legendary run" },
];

export const MAX_FREEZE_TOKENS = 2;
export const WEEKS_PER_FREEZE_TOKEN = 4;

/* ── Club ─────────────────────────────────────────────────────── */

export const CLUB = {
  name: "ActiveX",
  fullName: "ActiveX Sports Club",
  university: "MIU — Misr International University",
  tagline: "You didn't QUIT. You paused.",
  subTagline: "LineUpAgain",
  emailDomain: "miuegypt.edu.eg",
};
