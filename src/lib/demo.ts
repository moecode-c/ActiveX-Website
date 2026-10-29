/**
 * Demo data.
 *
 * The site renders fully before MongoDB is connected. Every query in
 * `queries.ts` falls back to this when MONGODB_URI is absent, so the design
 * and flows can be reviewed immediately. Once Atlas is wired up and the seed
 * script has run, real data takes over and nothing here is used.
 */

import { BADGES, DELEGATE, DEPARTMENTS } from "@/lib/constants";

const now = Date.now();
const days = (n: number) => new Date(now + n * 86400000).toISOString();

export const demoDepartments = DEPARTMENTS.map((d, i) => ({
  _id: `dept-${d.slug}`,
  slug: d.slug,
  name: d.name,
  color: d.color,
  icon: d.icon,
  order: i,
  description: {
    hr: "Recruitment, member care, and keeping the club's people side running.",
    pr: "Partnerships, sponsors, and how ActiveX talks to the world.",
    "media-design": "Photography, video, graphics — everything you see.",
    "coordination-events":
      "Designing the sessions, tournaments and socials, then making the logistics work.",
  }[d.slug],
  memberCount: [38, 29, 44, 52][i],
}));

export const demoEvents = [
  {
    _id: "evt-1",
    slug: "football-training-week-7",
    title: "Football Training — Week 7",
    type: "training",
    status: "published",
    startsAt: days(2),
    endsAt: days(2.1),
    venue: "MIU Main Field",
    capacity: 40,
    registeredCount: 31,
    xpValue: 50,
    description:
      "Conditioning, small-sided games and set-piece work. Bring both kits and plenty of water.",
    coverImage: "",
    tags: ["football", "training"],
  },
  {
    _id: "evt-2",
    slug: "basketball-3v3-night",
    title: "Basketball 3v3 Night",
    type: "match",
    status: "published",
    startsAt: days(5),
    endsAt: days(5.15),
    venue: "MIU Indoor Court",
    capacity: 24,
    registeredCount: 24,
    xpValue: 100,
    description: "Open 3v3 run. Teams drawn on the night, winners stay on.",
    coverImage: "",
    tags: ["basketball", "competitive"],
  },
  {
    _id: "evt-3",
    slug: "campus-cleanup-volunteering",
    title: "Campus Clean-Up Drive",
    type: "volunteering",
    status: "published",
    startsAt: days(8),
    endsAt: days(8.2),
    venue: "MIU Campus — Gate 2",
    capacity: 60,
    registeredCount: 19,
    xpValue: 150,
    description: "Four volunteering hours, counts double toward your streak.",
    coverImage: "",
    tags: ["volunteering", "community"],
  },
  {
    _id: "evt-4",
    slug: "sports-nutrition-workshop",
    title: "Sports Nutrition Workshop",
    type: "workshop",
    status: "published",
    startsAt: days(11),
    endsAt: days(11.1),
    venue: "Lecture Hall B2",
    capacity: 80,
    registeredCount: 52,
    xpValue: 75,
    description: "What to eat around training, with a guest dietitian.",
    coverImage: "",
    tags: ["workshop", "health"],
  },
  {
    _id: "evt-5",
    slug: "activex-season-social",
    title: "ActiveX Season Social",
    type: "social",
    status: "published",
    startsAt: days(15),
    endsAt: days(15.2),
    venue: "Student Hub",
    capacity: 120,
    registeredCount: 88,
    xpValue: 60,
    description: "Season awards, Trivia Cup finale, and the new board reveal.",
    coverImage: "",
    tags: ["social", "awards"],
  },
  {
    _id: "evt-6",
    slug: "volleyball-open-session",
    title: "Volleyball Open Session",
    type: "training",
    status: "published",
    startsAt: days(-3),
    endsAt: days(-2.9),
    venue: "MIU Indoor Court",
    capacity: 30,
    registeredCount: 27,
    xpValue: 50,
    description: "Beginner-friendly drills and open play.",
    coverImage: "",
    tags: ["volleyball"],
  },
];

const names = [
  "Youssef Hassan",
  "Nour El-Sayed",
  "Omar Khaled",
  "Mariam Fathy",
  "Karim Adel",
  "Salma Ibrahim",
  "Ahmed Tarek",
  "Farida Mostafa",
  "Mohamed Essam",
  "Hana Sherif",
  "Ziad Nabil",
  "Laila Samir",
];

/** Delegates sit on the board with everyone else and hold no department. */
const delegateIndices = new Set([3, 6, 9, 11]);

export const demoLeaderboard = names.map((name, i) => {
  const delegate = delegateIndices.has(i);
  return {
  _id: `user-${i + 1}`,
  rank: i + 1,
  name,
  username: name.toLowerCase().replace(/\s+/g, "."),
  avatar: "",
  track: (delegate ? "delegate" : "department") as "delegate" | "department",
  department: delegate ? null : demoDepartments[i % demoDepartments.length].name,
  departmentColor: delegate ? DELEGATE.color : demoDepartments[i % demoDepartments.length].color,
  xpSeason: 9400 - i * 640 - (i % 3) * 110,
  xpLifetime: 15200 - i * 810,
  streakWeeks: Math.max(0, 11 - i),
  attendanceCount: 64 - i * 4,
  change: [0, 2, -1, 1, 0, 3, -2, 0, 1, -1, 0, 2][i],
  };
});

export const demoSponsors = [
  {
    _id: "sp-1",
    name: "Nile Sports",
    slug: "nile-sports",
    tier: "title",
    url: "#",
    logo: "",
    description: "Kit and equipment partner for every ActiveX team.",
    offerCode: "ACTIVEX20",
    offerDescription: "20% off all team kit for ActiveX members.",
  },
  {
    _id: "sp-2",
    name: "Hydrate+",
    slug: "hydrate-plus",
    tier: "gold",
    url: "#",
    logo: "",
    description: "Official hydration partner.",
    offerCode: "AXHYDRATE",
    offerDescription: "Buy one get one free at the campus kiosk.",
  },
  {
    _id: "sp-3",
    name: "CampusFit Gym",
    slug: "campusfit",
    tier: "gold",
    url: "#",
    logo: "",
    description: "Training facility partner.",
    offerCode: "AXFIT",
    offerDescription: "Student membership at half price.",
  },
  {
    _id: "sp-4",
    name: "PrintWorks",
    slug: "printworks",
    tier: "silver",
    url: "#",
    logo: "",
    description: "Banners, signage and merch printing.",
    offerCode: "",
    offerDescription: "",
  },
  {
    _id: "sp-5",
    name: "Bean & Brew",
    slug: "bean-brew",
    tier: "silver",
    url: "#",
    logo: "",
    description: "Keeping the board awake since day one.",
    offerCode: "AXCOFFEE",
    offerDescription: "Free upsize on any drink.",
  },
  {
    _id: "sp-6",
    name: "MIU Student Union",
    slug: "miu-student-union",
    tier: "community",
    url: "#",
    logo: "",
    description: "Community partner.",
    offerCode: "",
    offerDescription: "",
  },
];

export const demoTournaments = [
  {
    _id: "tr-1",
    name: "The Comeback Athlete Academy",
    slug: "comeback-athlete-academy",
    sport: "Football",
    format: "league",
    status: "running",
    published: true,
    teamSize: 7,
    maxTeams: 10,
    startsAt: days(-21),
    description:
      "The flagship programme. Ten faculty squads, a full round-robin, one trophy — and a route back for anyone who stepped away.",
  },
  {
    _id: "tr-2",
    name: "Basketball Knockout Cup",
    slug: "basketball-knockout-cup",
    sport: "Basketball",
    format: "knockout",
    status: "running",
    published: true,
    teamSize: 5,
    maxTeams: 8,
    startsAt: days(-10),
    description: "Eight teams, single elimination, decided in one weekend.",
  },
  {
    _id: "tr-3",
    name: "Padel Doubles Open",
    slug: "padel-doubles-open",
    sport: "Padel",
    format: "knockout",
    status: "registration",
    published: true,
    teamSize: 2,
    maxTeams: 16,
    startsAt: days(18),
    description: "Open doubles bracket. Register as a pair.",
  },
];

const teamNames = [
  "Engineering FC",
  "Business United",
  "CS Spartans",
  "Pharmacy Rovers",
  "Dentistry Dynamo",
  "Mass Comm City",
  "Alsun Athletic",
  "Medicine Wanderers",
  "Faculty Select",
  "ActiveX Allstars",
];

export const demoStandings = teamNames.map((name, i) => {
  const played = 9;
  const won = Math.max(0, 8 - i);
  const drawn = i % 3;
  const lost = played - won - drawn;
  const gf = 24 - i * 2 + (i % 2);
  const ga = 6 + i * 2;
  return {
    position: i + 1,
    team: name,
    played,
    won,
    drawn,
    lost: Math.max(0, lost),
    goalsFor: gf,
    goalsAgainst: ga,
    goalDifference: gf - ga,
    points: won * 3 + drawn,
  };
});

export const demoTopScorers = [
  { name: "Youssef Hassan", team: "Engineering FC", goals: 11, assists: 4 },
  { name: "Omar Khaled", team: "CS Spartans", goals: 9, assists: 6 },
  { name: "Karim Adel", team: "Business United", goals: 8, assists: 3 },
  { name: "Ziad Nabil", team: "Pharmacy Rovers", goals: 7, assists: 5 },
  { name: "Ahmed Tarek", team: "Mass Comm City", goals: 6, assists: 7 },
];

export const demoMatches = [
  {
    _id: "m-1",
    round: 9,
    roundLabel: "Matchday 9",
    homeTeam: "Engineering FC",
    awayTeam: "CS Spartans",
    homeScore: 3,
    awayScore: 2,
    status: "finished",
    scheduledAt: days(-2),
    venue: "MIU Main Field",
    mvp: "Youssef Hassan",
  },
  {
    _id: "m-2",
    round: 9,
    roundLabel: "Matchday 9",
    homeTeam: "Business United",
    awayTeam: "Pharmacy Rovers",
    homeScore: 1,
    awayScore: 1,
    status: "finished",
    scheduledAt: days(-2),
    venue: "MIU Main Field",
    mvp: "Karim Adel",
  },
  {
    _id: "m-3",
    round: 10,
    roundLabel: "Matchday 10",
    homeTeam: "Engineering FC",
    awayTeam: "Business United",
    homeScore: null,
    awayScore: null,
    status: "scheduled",
    scheduledAt: days(4),
    venue: "MIU Main Field",
    mvp: null,
  },
  {
    _id: "m-4",
    round: 10,
    roundLabel: "Matchday 10",
    homeTeam: "CS Spartans",
    awayTeam: "Mass Comm City",
    homeScore: null,
    awayScore: null,
    status: "scheduled",
    scheduledAt: days(4),
    venue: "MIU Indoor Court",
    mvp: null,
  },
];

export const demoAnnouncements = [
  {
    _id: "an-1",
    title: "Season 2 kicks off next Saturday",
    body: "New season, fresh leaderboard. Lifetime XP stays — seasonal XP resets to zero for everyone. Registration for the Comeback Athlete Academy closes Thursday.",
    audience: "club",
    pinned: true,
    publishAt: days(-1),
    author: "Mohammed Essam",
    departmentName: null,
  },
  {
    _id: "an-2",
    title: "Media & Design: cover shoot Sunday",
    body: "Bring your cameras to the main field at 4 PM. We're shooting team portraits for the league page.",
    audience: "departments",
    pinned: false,
    publishAt: days(-2),
    author: "Farida Mostafa",
    departmentName: "Media & Design",
  },
  {
    _id: "an-3",
    title: "Trivia Night #4 opens Thursday 8 PM",
    body: "Twelve questions, ten-minute limit, one attempt. Speed counts. Window closes at 11 PM sharp.",
    audience: "club",
    pinned: false,
    publishAt: days(-3),
    author: "Salma Ibrahim",
    departmentName: null,
  },
];

export const demoQuizzes = [
  {
    _id: "qz-1",
    slug: "trivia-night-4",
    title: "Trivia Night #4",
    description: "Club history, the Olympics, and a few curveballs.",
    opensAt: days(1),
    closesAt: days(1.15),
    timeLimitSeconds: 600,
    questionCount: 12,
    status: "scheduled",
  },
  {
    _id: "qz-2",
    slug: "trivia-night-3",
    title: "Trivia Night #3",
    description: "Football special.",
    opensAt: days(-7),
    closesAt: days(-6.9),
    timeLimitSeconds: 600,
    questionCount: 10,
    status: "published",
  },
];

export const demoBadges = BADGES.map((b, i) => ({
  ...b,
  _id: `badge-${b.slug}`,
  earned: i < 5,
  earnedAt: i < 5 ? days(-10 - i * 4) : null,
  holders: 60 - i * 4,
}));

export const demoClubStats = {
  members: 284,
  eventsThisSeason: 47,
  volunteerHours: 1260,
  tournaments: 6,
  // Derived, so the headline figure can't contradict the list below it.
  departments: demoDepartments.length,
  xpAwarded: 184000,
};

/** The signed-in member used for dashboard previews without a database. */
export const demoMember = {
  _id: "user-9",
  name: "Mohammed Essam",
  username: "mohammed.essam",
  email: "mohammed.essam@miuegypt.edu.eg",
  avatar: "",
  role: "president" as const,
  department: null,
  departmentName: null,
  xpLifetime: 8420,
  xpSeason: 3180,
  streakWeeks: 7,
  longestStreak: 11,
  freezeTokens: 1,
  volunteerHours: 34,
  attendanceCount: 52,
  rank: 9,
  qrCode: "AX-DEMO-9",
  interests: ["Football", "Padel"],
};

/** 26 weeks of activity for the heatmap and trend charts. */
export const demoActivitySeries = Array.from({ length: 26 }, (_, i) => {
  const base = Math.sin(i / 3) * 2 + 3;
  const sessions = Math.max(0, Math.round(base + (i % 4 === 0 ? 2 : 0)));
  return {
    week: `W${i + 1}`,
    date: days(-((26 - i) * 7)),
    sessions,
    xp: sessions * 50 + (i % 5) * 40,
    hours: Math.round(sessions * 1.4),
  };
});

export const demoAttendanceTrend = Array.from({ length: 8 }, (_, i) => ({
  week: `W${i + 1}`,
  rate: 58 + Math.round(Math.sin(i / 1.6) * 14) + i,
}));

/* ── Applications ─────────────────────────────────────────── */

const applicantNames = [
  "Aya Mahmoud",
  "Tarek Saeed",
  "Jana Wael",
  "Seif El-Din",
  "Malak Rami",
  "Hassan Gamal",
  "Dina Ashraf",
  "Marwan Fouad",
  "Rana Hossam",
  "Kareem Sobhy",
  "Nada Yasser",
  "Bassel Amr",
];

const stages = ["new", "under_review", "interview_scheduled", "interviewed"] as const;
const sportsPool = [
  ["Football"],
  ["Basketball", "Gym"],
  [],
  ["Volleyball"],
  ["Hyrox", "Gym"],
  ["Padel", "Tennis"],
  [],
  ["Football", "Tennis"],
  ["Ping Pong"],
  ["Gym"],
  ["Ping Pong"],
  ["Martial Arts"],
];

export const demoApplications = applicantNames.map((name, i) => {
  const practised = sportsPool[i].length > 0;
  const decision = i < 8 ? "pending" : i < 10 ? "accepted" : "rejected";
  // One of the two accepted applicants came in as a delegate.
  const acceptedAsDelegate = i === 9;
  return {
    _id: `app-${i + 1}`,
    reference: `AX-${String(100000 + i * 7919).slice(0, 6)}`,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@miuegypt.edu.eg`,
    studentId: `2023/${11000 + i * 37}`,
    phone: `010${String(10000000 + i * 918273).slice(0, 8)}`,
    faculty: ["Engineering", "Business Administration", "Computer Science", "Pharmacy"][i % 4],
    major: ["Mechatronics", "Marketing", "Software", "Clinical"][i % 4],
    academicYear: ["Freshman", "Sophomore", "Junior", "Senior"][i % 4],
    gender: i % 2 ? "female" : "male",
    choice1: demoDepartments[i % demoDepartments.length]._id,
    choice2: demoDepartments[(i + 2) % demoDepartments.length]._id,
    choice3: demoDepartments[(i + 4) % demoDepartments.length]._id,
    openToOther: i % 3 !== 0,
    openToDelegate: i % 4 !== 0,
    sportBackground: {
      hasPracticed: practised,
      sports: sportsPool[i],
      yearsExperience: practised ? (i % 7) + 1 : 0,
      level: practised ? ["casual", "school", "club", "competitive"][i % 4] : "",
      stillPracticing: practised && i % 2 === 0,
      achievements: practised && i % 3 === 0 ? "School team captain, 2023 faculty cup winner" : "",
      interestedIn: practised ? [] : ["Padel", "Basketball"],
    },
    previousExperience:
      i % 3 === 0 ? "Organised the faculty sports day and ran the social media account." : "",
    skills: [
      ["Photography", "Graphic design"],
      ["Public speaking", "Leadership"],
      ["Excel / data", "Event logistics"],
      ["Social media", "Copywriting"],
    ][i % 4],
    portfolioUrl: i % 4 === 0 ? "https://behance.net/example" : "",
    cvUrl: "",
    hoursPerWeek: 4 + (i % 8),
    availability: ["Sat Evening", "Mon Afternoon", "Wed Evening"],
    whyActiveX:
      "I want to be part of something that keeps people moving, and I like that the club tracks progress instead of just attendance.",
    whyDepartment: "It matches what I already do, and I want to get better at it with a team.",
    heardFrom: ["Friend", "Instagram", "Club booth on campus"][i % 3],
    agreedToConduct: true,
    stage: stages[i % 4],
    decision,
    decisionReason: decision === "rejected" ? "Not enough availability this semester." : "",
    reviewer: null,
    interviewAt: i % 4 >= 2 ? days(2 + (i % 5)) : null,
    interviewers: [],
    interviewNotes:
      i % 4 === 3 ? "Confident, clear about what they want. Good fit for a people-facing role." : "",
    scoreCommunication: i % 4 === 3 ? 4 : 0,
    scoreCommitment: i % 4 === 3 ? 5 : 0,
    scoreSkills: i % 4 === 3 ? 3 : 0,
    scoreCultureFit: i % 4 === 3 ? 4 : 0,
    overallRating: i % 4 === 3 ? 4 : 0,
    assignedDepartment:
      decision === "accepted" && !acceptedAsDelegate
        ? demoDepartments[i % demoDepartments.length]._id
        : null,
    acceptedAs: decision === "accepted" ? (acceptedAsDelegate ? "delegate" : "department") : null,
    tags: i % 5 === 0 ? ["strong"] : [],
    comments: [],
    createdAt: days(-(i + 1) * 1.3),
  };
});

export const demoMembers = [...demoLeaderboard].map((m, i) => {
  // Delegates hold no club post and no department, so the track decides
  // before the index-based role pattern gets a say.
  const delegate = m.track === "delegate";
  const clubWide = i < 2;
  return {
  _id: m._id,
  name: m.name,
  username: m.username,
  email: `${m.username}@miuegypt.edu.eg`,
  avatar: "",
  role: delegate
    ? "member"
    : i === 0
      ? "president"
      : i === 1
        ? "vice_president"
        : i < 8
          ? (i % 3 === 0 ? "head" : "co_head")
          : "member",
  membership: delegate ? "delegate" : "department",
  department: clubWide || delegate ? null : demoDepartments[i % demoDepartments.length]._id,
  departmentName: clubWide || delegate ? null : demoDepartments[i % demoDepartments.length].name,
  departmentColor: delegate
    ? DELEGATE.color
    : clubWide
      ? "#FED501"
      : demoDepartments[i % demoDepartments.length].color,
  status: "active",
  studentId: `2022/${10000 + i * 53}`,
  phone: "010XXXXXXXX",
  xpLifetime: m.xpLifetime,
  xpSeason: m.xpSeason,
  streakWeeks: m.streakWeeks,
  attendanceCount: m.attendanceCount,
  volunteerHours: 30 - i * 2,
  joinedAt: days(-200 + i * 7),
  qrCode: `AX-DEMO-${i + 1}`,
  };
});

export const demoAuditLog = [
  { action: "application.accepted", actorName: "Mohammed Essam", summary: "accepted — Rana Hossam", createdAt: days(-0.2) },
  { action: "event.create", actorName: "Nour El-Sayed", summary: "Created 8 event(s): \"Football Training\"", createdAt: days(-0.9) },
  { action: "role.assign", actorName: "Mohammed Essam", summary: "Omar Khaled set to Head of PR", createdAt: days(-2.1) },
  { action: "xp.award", actorName: "Farida Mostafa", summary: "+150 XP to Ziad Nabil — Match win", createdAt: days(-3.4) },
  { action: "application.rejected", actorName: "Nour El-Sayed", summary: "rejected — Bassel Amr", createdAt: days(-4) },
];
