/**
 * View models.
 *
 * Queries can resolve from MongoDB or from the demo fallback, so every query
 * declares one of these as its return type. Pages then program against a
 * single stable shape instead of a union.
 */

import type { MembershipTrack, Rarity } from "@/lib/constants";

export interface DepartmentVM {
  _id: string;
  slug: string;
  name: string;
  color: string;
  icon: string;
  description?: string;
  order?: number;
  memberCount: number;
}

export interface PersonVM {
  _id?: string;
  name: string;
  username?: string;
  avatar?: string;
  role?: string;
}

export interface DepartmentBoardVM extends DepartmentVM {
  head: PersonVM | null;
  coHeads: PersonVM[];
}

export interface EventVM {
  _id: string;
  slug: string;
  title: string;
  type: string;
  status?: string;
  startsAt: string;
  endsAt?: string | null;
  venue?: string;
  mapUrl?: string;
  capacity?: number;
  registeredCount?: number;
  xpValue?: number;
  description?: string;
  coverImage?: string;
  gallery?: string[];
  tags?: string[];
  volunteerEvent?: boolean;
  /** False for events nobody is checked in to. Absent means tracked. */
  tracksAttendance?: boolean;
  checkInCode?: string;
}

export interface LeaderVM {
  _id: string;
  rank: number;
  name: string;
  username?: string;
  avatar?: string;
  /** Null for delegates and for the President and Vice President. */
  department?: string | null;
  departmentColor?: string;
  /** "delegate" means they rank without belonging to a department. */
  track?: MembershipTrack;
  xpSeason: number;
  xpLifetime?: number;
  streakWeeks?: number;
  attendanceCount?: number;
  change?: number;
}

export interface SponsorVM {
  _id: string;
  name: string;
  slug: string;
  tier: string;
  logo?: string;
  url?: string;
  description?: string;
  offerCode?: string;
  offerDescription?: string;
}

export interface TournamentVM {
  _id: string;
  name: string;
  slug: string;
  sport: string;
  format: string;
  status: string;
  published?: boolean;
  teamSize: number;
  maxTeams: number;
  startsAt?: string | null;
  description?: string;
  logo?: string;
  coverImage?: string;
  pointsWin?: number;
  pointsDraw?: number;
  pointsLoss?: number;
  tiebreakers?: string[];
  rules?: string;
  venues?: string[];
}

export interface TeamVM {
  _id: string;
  name: string;
  color?: string;
  seed?: number;
  group?: string;
  logo?: string;
  eliminated?: boolean;
}

export interface MatchVM {
  _id: string;
  round: number;
  roundLabel?: string;
  group?: string;
  bracketSlot?: number;
  homeTeam: string | { _id: string; name: string; color?: string } | null;
  awayTeam: string | { _id: string; name: string; color?: string } | null;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  scheduledAt?: string | null;
  venue?: string;
  mvp?: string | { _id: string; name: string } | null;
  events?: {
    _id?: string;
    minute: number;
    type: string;
    player?: { _id: string; name: string } | string | null;
    team?: string | null;
    note?: string;
  }[];
}

export interface StandingVM {
  position: number;
  team: string;
  teamId?: string;
  color?: string;
  group?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface ScorerVM {
  name: string;
  team: string;
  goals: number;
  assists: number;
}

export interface TournamentDetailVM {
  tournament: TournamentVM;
  teams: TeamVM[];
  matches: MatchVM[];
  standings: StandingVM[];
  topScorers: ScorerVM[];
}

export interface SeasonVM {
  _id: string;
  name: string;
  slug: string;
  startsAt: string;
  endsAt: string | null;
  active: boolean;
  archivedLeaderboard?: { user: string; name: string; xp: number; rank: number }[];
}

export interface AnnouncementVM {
  _id: string;
  title: string;
  body: string;
  image?: string;
  audience: string;
  pinned: boolean;
  publishAt: string;
  author?: string | { name: string; avatar?: string } | null;
  departmentName?: string | null;
  departments?: { _id: string; name: string; color: string }[];
}

export interface QuizVM {
  _id: string;
  slug: string;
  title: string;
  description?: string;
  opensAt: string;
  closesAt: string;
  timeLimitSeconds: number;
  questionCount?: number;
  questions?: unknown[];
  status: string;
  xpParticipate?: number;
  xpWin?: number;
}

export interface BadgeVM {
  _id?: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  rarity: Rarity;
  earned?: boolean;
  earnedAt?: string | null;
  holders?: number;
  condition?: { metric: string; gte: number } | null;
}

export interface ClubStatsVM {
  members: number;
  eventsThisSeason: number;
  volunteerHours: number;
  tournaments: number;
  departments: number;
  xpAwarded: number;
}

export interface AdminOverviewVM {
  members: number;
  pendingApplications: number;
  upcomingEvents: number;
  attendanceRate: number;
  activeStreaks: number;
  attendanceTrend: { week: string; rate: number }[];
  departments: (DepartmentVM & {
    attendanceRate?: number;
    lastAnnouncementAt?: string | null;
  })[];
}

export interface LeadershipVM {
  presidents: PersonVM[];
  vicePresidents: PersonVM[];
}

export interface SettingsVM {
  clubName: string;
  tagline?: string;
  about?: string;
  foundedYear?: number;
  applicationsOpen: boolean;
  currentCycle: string;
  maintenanceMode: boolean;
  xpRules: Record<string, number>;
  levels: { key: string; name: string; minXp: number; color: string }[];
  socials?: Record<string, string>;
}
