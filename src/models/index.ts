import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import {
  ROLES,
  EVENT_TYPES,
  EVENT_STATUSES,
  REGISTRATION_STATUSES,
  APPLICATION_STAGES,
  APPLICATION_DECISIONS,
  TOURNAMENT_FORMATS,
  MATCH_STATUSES,
  QUESTION_TYPES,
  QUIZ_STATUSES,
  SPONSOR_TIERS,
  RARITIES,
  MEMBERSHIP_TRACKS,
} from "@/lib/constants";

const eventTypeKeys = EVENT_TYPES.map((t) => t.key);
const formatKeys = TOURNAMENT_FORMATS.map((f) => f.key);
const sponsorTierKeys = SPONSOR_TIERS.map((t) => t.key);

/** Re-use a compiled model across hot reloads. */
function model<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

const objectId = Schema.Types.ObjectId;

/* ═══════════════════════════════════════════════════════════════
   Department
   ═══════════════════════════════════════════════════════════════ */

const departmentSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    color: { type: String, default: "#203FD7" },
    icon: { type: String, default: "Users" },
    coverImage: { type: String, default: "" },
    order: { type: Number, default: 0 },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type DepartmentDoc = InferSchemaType<typeof departmentSchema> & { _id: mongoose.Types.ObjectId };
export const Department = model<DepartmentDoc>("Department", departmentSchema);

/* ═══════════════════════════════════════════════════════════════
   User — one exclusive role, one department
   ═══════════════════════════════════════════════════════════════ */

const sportBackgroundSchema = new Schema(
  {
    hasPracticed: { type: Boolean, default: false },
    sports: { type: [String], default: [] },
    yearsExperience: { type: Number, default: 0 },
    level: { type: String, default: "" },
    stillPracticing: { type: Boolean, default: false },
    achievements: { type: String, default: "" },
    interestedIn: { type: [String], default: [] },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },

    // Exactly one role. No dual-holding.
    role: { type: String, enum: ROLES, default: "member", index: true },
    // How they belong: inside a department, or as a club-wide delegate.
    membership: {
      type: String,
      enum: MEMBERSHIP_TRACKS,
      default: "department",
      index: true,
    },
    // Required for head / co_head / member on the department track.
    // Null for president / vice_president and for every delegate.
    department: { type: objectId, ref: "Department", default: null, index: true },

    status: {
      type: String,
      enum: ["applicant", "active", "suspended", "alumni", "deactivated"],
      default: "applicant",
      index: true,
    },

    studentId: { type: String, default: "", index: true },
    phone: { type: String, default: "" },
    faculty: { type: String, default: "" },
    major: { type: String, default: "" },
    academicYear: { type: String, default: "" },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, default: "" },

    avatar: { type: String, default: "" },
    bio: { type: String, default: "" },

    sportBackground: { type: sportBackgroundSchema, default: () => ({}) },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },

    // Gamification
    xpLifetime: { type: Number, default: 0, index: true },
    xpSeason: { type: Number, default: 0, index: true },
    levelKey: { type: String, default: "rookie" },

    streakWeeks: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    freezeTokens: { type: Number, default: 0 },
    lastQualifyingWeek: { type: String, default: "" },

    volunteerHours: { type: Number, default: 0 },
    attendanceCount: { type: Number, default: 0 },

    // Per-member QR payload
    qrCode: { type: String, default: "", index: true },

    // Private board notes
    internalNotes: { type: String, default: "" },

    referredBy: { type: objectId, ref: "User", default: null },
    joinedAt: { type: Date, default: Date.now },
    lastLoginAt: { type: Date, default: null },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, department: 1 });
userSchema.index({ xpSeason: -1 });
// The leaderboard's delegate filter and the delegate roster both read this.
userSchema.index({ membership: 1, status: 1 });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User = model<UserDoc>("User", userSchema);

/* ═══════════════════════════════════════════════════════════════
   Application
   ═══════════════════════════════════════════════════════════════ */

const reviewCommentSchema = new Schema(
  {
    author: { type: objectId, ref: "User", required: true },
    body: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const applicationSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    cycle: { type: String, default: "", index: true },

    // Linked shell account (created inactive at submit time)
    user: { type: objectId, ref: "User", default: null },

    // Step 1 — personal
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, index: true },
    studentId: { type: String, required: true, index: true },
    phone: { type: String, required: true },
    faculty: { type: String, default: "" },
    major: { type: String, default: "" },
    academicYear: { type: String, default: "" },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, default: "" },

    // Step 2 — department preference
    choice1: { type: objectId, ref: "Department", default: null },
    choice2: { type: objectId, ref: "Department", default: null },
    choice3: { type: objectId, ref: "Department", default: null },
    openToOther: { type: Boolean, default: true },
    // "If no department has room, I'd still join as a delegate."
    openToDelegate: { type: Boolean, default: true },

    // Step 3 — sport background
    sportBackground: { type: sportBackgroundSchema, default: () => ({}) },

    // Step 4 — experience
    previousExperience: { type: String, default: "" },
    skills: { type: [String], default: [] },
    portfolioUrl: { type: String, default: "" },
    cvUrl: { type: String, default: "" },

    // Step 5 — commitment
    hoursPerWeek: { type: Number, default: 0 },
    availability: { type: [String], default: [] },
    whyActiveX: { type: String, default: "" },
    whyDepartment: { type: String, default: "" },
    heardFrom: { type: String, default: "" },
    agreedToConduct: { type: Boolean, default: false },

    // ── Admin-filled ──
    stage: { type: String, enum: APPLICATION_STAGES, default: "new", index: true },
    decision: { type: String, enum: APPLICATION_DECISIONS, default: "pending", index: true },
    decisionReason: { type: String, default: "" },
    decidedBy: { type: objectId, ref: "User", default: null },
    decidedAt: { type: Date, default: null },

    reviewer: { type: objectId, ref: "User", default: null, index: true },
    interviewAt: { type: Date, default: null },
    interviewers: [{ type: objectId, ref: "User" }],
    interviewNotes: { type: String, default: "" },

    scoreCommunication: { type: Number, default: 0, min: 0, max: 5 },
    scoreCommitment: { type: Number, default: 0, min: 0, max: 5 },
    scoreSkills: { type: Number, default: 0, min: 0, max: 5 },
    scoreCultureFit: { type: Number, default: 0, min: 0, max: 5 },

    assignedDepartment: { type: objectId, ref: "Department", default: null },
    // Which track the board accepted them onto. "delegate" leaves
    // assignedDepartment null on purpose.
    acceptedAs: { type: String, enum: MEMBERSHIP_TRACKS, default: "department" },
    tags: { type: [String], default: [] },
    comments: { type: [reviewCommentSchema], default: [] },
  },
  { timestamps: true },
);

applicationSchema.virtual("overallRating").get(function () {
  const s = [
    this.scoreCommunication,
    this.scoreCommitment,
    this.scoreSkills,
    this.scoreCultureFit,
  ].filter((n) => typeof n === "number" && n > 0);
  if (!s.length) return 0;
  return Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10;
});
applicationSchema.set("toJSON", { virtuals: true });
applicationSchema.set("toObject", { virtuals: true });

export type ApplicationDoc = InferSchemaType<typeof applicationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Application = model<ApplicationDoc>("Application", applicationSchema);

/* ═══════════════════════════════════════════════════════════════
   Event
   ═══════════════════════════════════════════════════════════════ */

const eventSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: "" },
    type: { type: String, enum: eventTypeKeys, default: "training", index: true },
    status: { type: String, enum: EVENT_STATUSES, default: "draft", index: true },

    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, default: null },

    venue: { type: String, default: "" },
    mapUrl: { type: String, default: "" },

    capacity: { type: Number, default: 0 }, // 0 = unlimited
    registrationOpensAt: { type: Date, default: null },
    registrationClosesAt: { type: Date, default: null },
    membersOnly: { type: Boolean, default: true },

    coverImage: { type: String, default: "" },
    gallery: { type: [String], default: [] },
    tags: { type: [String], default: [] },

    xpValue: { type: Number, default: 50 },
    countsForStreak: { type: Boolean, default: true },
    volunteerEvent: { type: Boolean, default: false },

    // QR check-in
    /**
     * Off for anything nobody is scanned into — a social, a deadline, an
     * away fixture people travel to themselves. The check-in code is still
     * minted and kept, so turning this back on restores the same code.
     */
    tracksAttendance: { type: Boolean, default: true },
    checkInCode: { type: String, default: "", index: true },
    checkInOpensMinutesBefore: { type: Number, default: 30 },

    // Recurrence bookkeeping
    recurrenceGroup: { type: String, default: "", index: true },

    createdBy: { type: objectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export type EventDoc = InferSchemaType<typeof eventSchema> & { _id: mongoose.Types.ObjectId };
export const ClubEvent = model<EventDoc>("ClubEvent", eventSchema);

/* ═══════════════════════════════════════════════════════════════
   Registration + Attendance
   ═══════════════════════════════════════════════════════════════ */

const registrationSchema = new Schema(
  {
    event: { type: objectId, ref: "ClubEvent", required: true, index: true },
    user: { type: objectId, ref: "User", required: true, index: true },
    status: { type: String, enum: REGISTRATION_STATUSES, default: "registered", index: true },
    waitlistPosition: { type: Number, default: 0 },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
registrationSchema.index({ event: 1, user: 1 }, { unique: true });

export type RegistrationDoc = InferSchemaType<typeof registrationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Registration = model<RegistrationDoc>("Registration", registrationSchema);

const attendanceSchema = new Schema(
  {
    event: { type: objectId, ref: "ClubEvent", required: true, index: true },
    user: { type: objectId, ref: "User", required: true, index: true },
    checkedInAt: { type: Date, default: Date.now },
    method: { type: String, enum: ["qr_member", "qr_event", "manual"], default: "qr_member" },
    checkedInBy: { type: objectId, ref: "User", default: null },
    overrideReason: { type: String, default: "" },
    late: { type: Boolean, default: false },
    volunteerHours: { type: Number, default: 0 },
  },
  { timestamps: true },
);
attendanceSchema.index({ event: 1, user: 1 }, { unique: true });

export type AttendanceDoc = InferSchemaType<typeof attendanceSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Attendance = model<AttendanceDoc>("Attendance", attendanceSchema);

/* ═══════════════════════════════════════════════════════════════
   XP ledger — append only
   ═══════════════════════════════════════════════════════════════ */

const xpLedgerSchema = new Schema(
  {
    user: { type: objectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true },
    reason: { type: String, required: true },
    ruleKey: { type: String, default: "" },
    sourceType: { type: String, default: "manual" },
    sourceId: { type: objectId, default: null },
    season: { type: objectId, ref: "Season", default: null, index: true },
    awardedBy: { type: objectId, ref: "User", default: null },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

export type XpLedgerDoc = InferSchemaType<typeof xpLedgerSchema> & { _id: mongoose.Types.ObjectId };
export const XpLedger = model<XpLedgerDoc>("XpLedger", xpLedgerSchema);

/* ═══════════════════════════════════════════════════════════════
   Badges — seeded with a starting set, then the President and VP's to run
   ═══════════════════════════════════════════════════════════════ */

const badgeSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    icon: { type: String, default: "Award" },
    rarity: { type: String, enum: RARITIES, default: "common" },
    condition: { type: Schema.Types.Mixed, default: null },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type BadgeDoc = InferSchemaType<typeof badgeSchema> & { _id: mongoose.Types.ObjectId };
export const Badge = model<BadgeDoc>("Badge", badgeSchema);

const userBadgeSchema = new Schema(
  {
    user: { type: objectId, ref: "User", required: true, index: true },
    badge: { type: objectId, ref: "Badge", required: true, index: true },
    awardedAt: { type: Date, default: Date.now },
    awardedBy: { type: objectId, ref: "User", default: null },
    note: { type: String, default: "" },
  },
  { timestamps: true },
);
userBadgeSchema.index({ user: 1, badge: 1 }, { unique: true });

export type UserBadgeDoc = InferSchemaType<typeof userBadgeSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const UserBadge = model<UserBadgeDoc>("UserBadge", userBadgeSchema);

/* ═══════════════════════════════════════════════════════════════
   Announcements
   ═══════════════════════════════════════════════════════════════ */

const announcementSchema = new Schema(
  {
    title: { type: String, required: true },
    body: { type: String, required: true },
    image: { type: String, default: "" },
    audience: { type: String, enum: ["club", "departments"], default: "club", index: true },
    departments: [{ type: objectId, ref: "Department" }],
    pinned: { type: Boolean, default: false, index: true },
    publishAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, default: null },
    author: { type: objectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export type AnnouncementDoc = InferSchemaType<typeof announcementSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Announcement = model<AnnouncementDoc>("Announcement", announcementSchema);

const announcementReadSchema = new Schema({
  announcement: { type: objectId, ref: "Announcement", required: true, index: true },
  user: { type: objectId, ref: "User", required: true, index: true },
  readAt: { type: Date, default: Date.now },
});
announcementReadSchema.index({ announcement: 1, user: 1 }, { unique: true });

export type AnnouncementReadDoc = InferSchemaType<typeof announcementReadSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const AnnouncementRead = model<AnnouncementReadDoc>(
  "AnnouncementRead",
  announcementReadSchema,
);

/* ═══════════════════════════════════════════════════════════════
   Magazine
   Pages are stored as one validated JSON array (see lib/magazine.ts):
   they are always read and written whole, and the shape is checked
   by zod before it gets here.
   ═══════════════════════════════════════════════════════════════ */

const magazineIssueSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    issueNumber: { type: Number, default: 1 },
    description: { type: String, default: "" },
    masthead: { type: String, default: "ActiveX Magazine" },
    accent: { type: String, default: "#FED501" },
    coverImage: { type: String, default: "" },
    pages: { type: [Schema.Types.Mixed], default: [] },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    publishedAt: { type: Date, default: null, index: true },
    author: { type: objectId, ref: "User", default: null },
    lastEditedBy: { type: objectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);

export type MagazineIssueDoc = InferSchemaType<typeof magazineIssueSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const MagazineIssue = model<MagazineIssueDoc>("MagazineIssue", magazineIssueSchema);

/* ═══════════════════════════════════════════════════════════════
   Tournaments
   ═══════════════════════════════════════════════════════════════ */

const tournamentSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    sport: { type: String, default: "Football" },
    description: { type: String, default: "" },
    logo: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    season: { type: objectId, ref: "Season", default: null, index: true },

    format: { type: String, enum: formatKeys, default: "knockout" },
    teamSize: { type: Number, default: 5 },
    maxTeams: { type: Number, default: 16 },
    soloEntry: { type: Boolean, default: false },

    registrationOpensAt: { type: Date, default: null },
    registrationClosesAt: { type: Date, default: null },
    rosterLockAt: { type: Date, default: null },
    startsAt: { type: Date, default: null },

    // Fully editable rules
    pointsWin: { type: Number, default: 3 },
    pointsDraw: { type: Number, default: 1 },
    pointsLoss: { type: Number, default: 0 },
    tiebreakers: { type: [String], default: ["goal_difference", "goals_for", "head_to_head"] },
    groupCount: { type: Number, default: 2 },
    advancePerGroup: { type: Number, default: 2 },
    matchDuration: { type: Number, default: 60 },
    venues: { type: [String], default: [] },
    rules: { type: String, default: "" },

    seeding: { type: String, enum: ["manual", "random", "xp"], default: "random" },
    published: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["setup", "registration", "running", "finished"],
      default: "setup",
      index: true,
    },
    champion: { type: objectId, ref: "Team", default: null },
    createdBy: { type: objectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export type TournamentDoc = InferSchemaType<typeof tournamentSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Tournament = model<TournamentDoc>("Tournament", tournamentSchema);

const teamSchema = new Schema(
  {
    tournament: { type: objectId, ref: "Tournament", required: true, index: true },
    name: { type: String, required: true },
    logo: { type: String, default: "" },
    color: { type: String, default: "#203FD7" },
    captain: { type: objectId, ref: "User", default: null },
    players: [{ type: objectId, ref: "User" }],
    approved: { type: Boolean, default: false, index: true },
    seed: { type: Number, default: 0 },
    group: { type: String, default: "" },
    eliminated: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type TeamDoc = InferSchemaType<typeof teamSchema> & { _id: mongoose.Types.ObjectId };
export const Team = model<TeamDoc>("Team", teamSchema);

const matchEventSchema = new Schema(
  {
    minute: { type: Number, default: 0 },
    type: { type: String, enum: ["goal", "assist", "yellow", "red", "sub"], default: "goal" },
    player: { type: objectId, ref: "User", default: null },
    team: { type: objectId, ref: "Team", default: null },
    note: { type: String, default: "" },
  },
  { _id: true },
);

const matchSchema = new Schema(
  {
    tournament: { type: objectId, ref: "Tournament", required: true, index: true },
    round: { type: Number, default: 1, index: true },
    roundLabel: { type: String, default: "" },
    group: { type: String, default: "" },
    bracketSlot: { type: Number, default: 0 },
    /** Knockout: which match the winner feeds into. */
    nextMatch: { type: objectId, ref: "Match", default: null },
    nextSlot: { type: Number, default: 0 },

    homeTeam: { type: objectId, ref: "Team", default: null },
    awayTeam: { type: objectId, ref: "Team", default: null },
    homeScore: { type: Number, default: null },
    awayScore: { type: Number, default: null },
    winner: { type: objectId, ref: "Team", default: null },

    scheduledAt: { type: Date, default: null, index: true },
    venue: { type: String, default: "" },
    status: { type: String, enum: MATCH_STATUSES, default: "scheduled", index: true },

    events: { type: [matchEventSchema], default: [] },
    mvp: { type: objectId, ref: "User", default: null },
    mvpVotingOpen: { type: Boolean, default: false },
    mvpVotingClosesAt: { type: Date, default: null },

    notes: { type: String, default: "" },
    photos: { type: [String], default: [] },
  },
  { timestamps: true },
);

export type MatchDoc = InferSchemaType<typeof matchSchema> & { _id: mongoose.Types.ObjectId };
export const Match = model<MatchDoc>("Match", matchSchema);

const mvpVoteSchema = new Schema({
  match: { type: objectId, ref: "Match", required: true, index: true },
  voter: { type: objectId, ref: "User", required: true, index: true },
  player: { type: objectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
});
mvpVoteSchema.index({ match: 1, voter: 1 }, { unique: true });

export type MvpVoteDoc = InferSchemaType<typeof mvpVoteSchema> & { _id: mongoose.Types.ObjectId };
export const MvpVote = model<MvpVoteDoc>("MvpVote", mvpVoteSchema);

/* ═══════════════════════════════════════════════════════════════
   Trivia — asynchronous quizzes
   ═══════════════════════════════════════════════════════════════ */

const questionSchema = new Schema(
  {
    type: { type: String, enum: QUESTION_TYPES, default: "multiple_choice" },
    prompt: { type: String, required: true },
    image: { type: String, default: "" },
    options: { type: [String], default: [] },
    correctIndex: { type: Number, default: 0 },
    correctText: { type: String, default: "" },
    points: { type: Number, default: 100 },
    category: { type: String, default: "" },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    explanation: { type: String, default: "" },
  },
  { _id: true },
);

/** Reusable bank question. */
const bankQuestionSchema = new Schema(
  {
    type: { type: String, enum: QUESTION_TYPES, default: "multiple_choice" },
    prompt: { type: String, required: true },
    image: { type: String, default: "" },
    options: { type: [String], default: [] },
    correctIndex: { type: Number, default: 0 },
    correctText: { type: String, default: "" },
    category: { type: String, default: "", index: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    explanation: { type: String, default: "" },
    createdBy: { type: objectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export type BankQuestionDoc = InferSchemaType<typeof bankQuestionSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const BankQuestion = model<BankQuestionDoc>("BankQuestion", bankQuestionSchema);

const quizSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    season: { type: objectId, ref: "Season", default: null, index: true },

    opensAt: { type: Date, required: true, index: true },
    closesAt: { type: Date, required: true, index: true },
    timeLimitSeconds: { type: Number, default: 600 },
    attemptsAllowed: { type: Number, default: 1 },

    questions: { type: [questionSchema], default: [] },
    shuffleQuestions: { type: Boolean, default: true },
    shuffleOptions: { type: Boolean, default: true },
    speedBonus: { type: Boolean, default: true },
    showAnswersAfterClose: { type: Boolean, default: true },

    xpParticipate: { type: Number, default: 50 },
    xpWin: { type: Number, default: 300 },

    status: { type: String, enum: QUIZ_STATUSES, default: "draft", index: true },
    resultsPublishedAt: { type: Date, default: null },
    createdBy: { type: objectId, ref: "User", default: null },
  },
  { timestamps: true },
);

export type QuizDoc = InferSchemaType<typeof quizSchema> & { _id: mongoose.Types.ObjectId };
export const Quiz = model<QuizDoc>("Quiz", quizSchema);

const quizAttemptSchema = new Schema(
  {
    quiz: { type: objectId, ref: "Quiz", required: true, index: true },
    user: { type: objectId, ref: "User", required: true, index: true },
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
    /** Map of question _id -> answer (index for choice types, string for text). */
    answers: { type: Schema.Types.Mixed, default: {} },
    questionOrder: { type: [String], default: [] },
    correctCount: { type: Number, default: 0 },
    score: { type: Number, default: 0, index: true },
    timeTakenSeconds: { type: Number, default: 0 },
    scored: { type: Boolean, default: false },
  },
  { timestamps: true },
);
quizAttemptSchema.index({ quiz: 1, user: 1 }, { unique: true });

export type QuizAttemptDoc = InferSchemaType<typeof quizAttemptSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const QuizAttempt = model<QuizAttemptDoc>("QuizAttempt", quizAttemptSchema);

/* ═══════════════════════════════════════════════════════════════
   Sponsors
   ═══════════════════════════════════════════════════════════════ */

const sponsorSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    logo: { type: String, default: "" },
    url: { type: String, default: "" },
    description: { type: String, default: "" },
    tier: { type: String, enum: sponsorTierKeys, default: "community", index: true },
    contactName: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    contractStart: { type: Date, default: null },
    contractEnd: { type: Date, default: null },
    offerCode: { type: String, default: "" },
    offerDescription: { type: String, default: "" },
    membersOnlyOffer: { type: Boolean, default: true },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export type SponsorDoc = InferSchemaType<typeof sponsorSchema> & { _id: mongoose.Types.ObjectId };
export const Sponsor = model<SponsorDoc>("Sponsor", sponsorSchema);

/* ═══════════════════════════════════════════════════════════════
   Seasons + Hall of Fame
   ═══════════════════════════════════════════════════════════════ */

const seasonSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    active: { type: Boolean, default: false, index: true },
    archivedLeaderboard: {
      type: [
        {
          user: { type: objectId, ref: "User" },
          name: String,
          xp: Number,
          rank: Number,
          _id: false,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export type SeasonDoc = InferSchemaType<typeof seasonSchema> & { _id: mongoose.Types.ObjectId };
export const Season = model<SeasonDoc>("Season", seasonSchema);

/* ═══════════════════════════════════════════════════════════════
   Audit log
   ═══════════════════════════════════════════════════════════════ */

const auditLogSchema = new Schema({
  actor: { type: objectId, ref: "User", default: null, index: true },
  actorName: { type: String, default: "" },
  action: { type: String, required: true, index: true },
  entityType: { type: String, default: "" },
  entityId: { type: String, default: "" },
  summary: { type: String, default: "" },
  before: { type: Schema.Types.Mixed, default: null },
  after: { type: Schema.Types.Mixed, default: null },
  createdAt: { type: Date, default: Date.now, index: true },
});

export type AuditLogDoc = InferSchemaType<typeof auditLogSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const AuditLog = model<AuditLogDoc>("AuditLog", auditLogSchema);

/* ═══════════════════════════════════════════════════════════════
   Settings — single document
   ═══════════════════════════════════════════════════════════════ */

const settingsSchema = new Schema(
  {
    key: { type: String, default: "global", unique: true },
    clubName: { type: String, default: "ActiveX" },
    tagline: { type: String, default: "You didn't QUIT. You paused." },
    about: { type: String, default: "" },
    foundedYear: { type: Number, default: 0 },
    logoUrl: { type: String, default: "" },
    stampUrl: { type: String, default: "" },
    socials: { type: Schema.Types.Mixed, default: {} },

    applicationsOpen: { type: Boolean, default: true },
    currentCycle: { type: String, default: "" },
    maintenanceMode: { type: Boolean, default: false },

    xpRules: { type: Schema.Types.Mixed, default: {} },
    levels: { type: Schema.Types.Mixed, default: [] },

    features: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Settings = model<SettingsDoc>("Settings", settingsSchema);
