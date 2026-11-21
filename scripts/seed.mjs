/**
 * Seeds a fresh ActiveX database.
 *
 *   npm run seed
 *
 * Creates the departments, the fixed badge set, default settings, an
 * opening season, a President account you can log in with, and an Admin Dev
 * account for whoever maintains the site. Pass --demo to also fill it with a
 * club: members, events and attendance going back four months, a round-robin
 * league and a knockout cup, two trivia nights, and the sponsors that pay for
 * it.
 *
 * Set DEV_EMAIL / DEV_PASSWORD in .env.local to pick the Admin Dev's
 * credentials. Without them it lands on dev@miuegypt.edu.eg with a password
 * printed once at the end.
 *
 * Safe to re-run: existing records are left alone.
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const { MONGODB_URI, DEV_EMAIL, DEV_PASSWORD } = process.env;
const DEMO = process.argv.includes("--demo");

if (!MONGODB_URI) {
  console.error("\n  MONGODB_URI is not set.");
  console.error("  Copy .env.example to .env.local and add your MongoDB Atlas string.\n");
  process.exit(1);
}

const DEPARTMENTS = [
  { slug: "hr", name: "HR", color: "#2F8FD8", icon: "Users", description: "Recruitment, member care, and keeping the club's people side running." },
  { slug: "pr", name: "PR", color: "#7C5CD6", icon: "Megaphone", description: "Partnerships, sponsors, and how ActiveX talks to the world." },
  { slug: "media-design", name: "Media & Design", color: "#E07B39", icon: "Camera", description: "Photography, video, graphics — everything you see." },
  { slug: "coordination-events", name: "Coordination & Events", color: "#4C9F70", icon: "CalendarDays", description: "Designing the sessions, tournaments and socials, then making the logistics work." },
];

const BADGES = [
  { slug: "new-recruit", name: "New Recruit", description: "Welcome to ActiveX. Your application was accepted.", icon: "Sparkles", rarity: "common", condition: null },
  { slug: "founding-member", name: "Founding Member", description: "One of the first 100 members of ActiveX.", icon: "Crown", rarity: "legendary", condition: null },
  { slug: "early-bird", name: "Early Bird", description: "First to check in at 5 different events.", icon: "Sunrise", rarity: "rare", condition: { metric: "first_checkins", gte: 5 } },
  { slug: "team-player", name: "Team Player", description: "Took part in 5 team events.", icon: "Users", rarity: "common", condition: { metric: "team_events", gte: 5 } },
  { slug: "event-champion", name: "Event Champion", description: "Won an ActiveX tournament.", icon: "Trophy", rarity: "epic", condition: { metric: "tournament_wins", gte: 1 } },
  { slug: "iron-streak", name: "Iron Streak", description: "Held an 8-week participation streak.", icon: "Flame", rarity: "epic", condition: { metric: "streak_weeks", gte: 8 } },
  { slug: "night-owl", name: "Night Owl", description: "Attended 10 sessions starting after 8 PM.", icon: "Moon", rarity: "rare", condition: { metric: "late_sessions", gte: 10 } },
  { slug: "comeback-kid", name: "Comeback Kid", description: "You didn't quit. You paused. Then you lined up again.", icon: "RotateCcw", rarity: "epic", condition: { metric: "comebacks", gte: 1 } },
  { slug: "volunteer-hero", name: "Volunteer Hero", description: "Logged 20 volunteering hours.", icon: "HeartHandshake", rarity: "epic", condition: { metric: "volunteer_hours", gte: 20 } },
  { slug: "perfect-month", name: "Perfect Month", description: "Attended every event you registered for in a calendar month.", icon: "CalendarCheck", rarity: "rare", condition: { metric: "perfect_months", gte: 1 } },
  { slug: "trivia-master", name: "Trivia Master", description: "Topped the leaderboard on a trivia night.", icon: "Brain", rarity: "epic", condition: { metric: "trivia_wins", gte: 1 } },
  { slug: "century-club", name: "Century Club", description: "Checked in to 100 ActiveX activities.", icon: "Medal", rarity: "legendary", condition: { metric: "attendance_count", gte: 100 } },
];

const LEVELS = [
  { key: "rookie", name: "Rookie", minXp: 0, color: "#9AA3B8" },
  { key: "starter", name: "Starter", minXp: 500, color: "#4C9F70" },
  { key: "regular", name: "Regular", minXp: 1500, color: "#2F8FD8" },
  { key: "veteran", name: "Veteran", minXp: 3500, color: "#7C5CD6" },
  { key: "captain", name: "Captain", minXp: 7000, color: "#E07B39" },
  { key: "elite", name: "Elite", minXp: 12000, color: "#FED501" },
  { key: "legend", name: "Legend", minXp: 20000, color: "#FF4D6D" },
];

const XP_RULES = {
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

/* ── Demo fixtures ────────────────────────────────────────────── */

const SPONSORS = [
  { name: "Nile Sports", slug: "nile-sports", tier: "title", description: "Kit and equipment partner for every ActiveX team.", contactName: "Rania Zaki", offerCode: "ACTIVEX20", offerDescription: "20% off all team kit for ActiveX members." },
  { name: "Hydrate+", slug: "hydrate-plus", tier: "gold", description: "Official hydration partner.", contactName: "Tamer Fouad", offerCode: "AXHYDRATE", offerDescription: "Buy one get one free at the campus kiosk." },
  { name: "CampusFit Gym", slug: "campusfit", tier: "gold", description: "Training facility partner.", contactName: "Dina Shawky", offerCode: "AXFIT", offerDescription: "Student membership at half price." },
  { name: "PrintWorks", slug: "printworks", tier: "silver", description: "Banners, signage and merch printing.", contactName: "Hossam Ali", offerCode: "", offerDescription: "" },
  { name: "Bean & Brew", slug: "bean-brew", tier: "silver", description: "Keeping the board awake since day one.", contactName: "Mona Adly", offerCode: "AXCOFFEE", offerDescription: "Free upsize on any drink." },
  { name: "MIU Student Union", slug: "miu-student-union", tier: "community", description: "Community partner.", contactName: "Student Union office", offerCode: "", offerDescription: "" },
];

/** Ten faculty squads for the flagship league, strongest seed first. */
const LEAGUE_TEAMS = [
  { name: "Engineering FC", color: "#203FD7" },
  { name: "Business United", color: "#E07B39" },
  { name: "CS Spartans", color: "#4C9F70" },
  { name: "Pharmacy Rovers", color: "#7C5CD6" },
  { name: "Dentistry Dynamo", color: "#2F8FD8" },
  { name: "Mass Comm City", color: "#FF4D6D" },
  { name: "Alsun Athletic", color: "#0B1033" },
  { name: "Medicine Wanderers", color: "#1F8A70" },
  { name: "Faculty Select", color: "#B88A00" },
  { name: "ActiveX Allstars", color: "#FED501" },
];

const CUP_TEAMS = [
  { name: "Engineering Eagles", color: "#203FD7" },
  { name: "Business Ballers", color: "#E07B39" },
  { name: "CS Dunkers", color: "#4C9F70" },
  { name: "Pharmacy Pistons", color: "#7C5CD6" },
  { name: "Dentistry Drillers", color: "#2F8FD8" },
  { name: "Mass Comm Hoops", color: "#FF4D6D" },
  { name: "Alsun Arrows", color: "#0B1033" },
  { name: "Medicine Magic", color: "#1F8A70" },
];

const TRIVIA_FOOTBALL = [
  { prompt: "Which country has won the most FIFA World Cups?", options: ["Germany", "Brazil", "Italy", "Argentina"], correctIndex: 1, category: "Football", difficulty: "easy", explanation: "Brazil have five, from 1958 to 2002." },
  { prompt: "How many players does each side put on the pitch in a standard match?", options: ["9", "10", "11", "12"], correctIndex: 2, category: "Football", difficulty: "easy" },
  { type: "true_false", prompt: "A goalkeeper may handle the ball outside their own penalty area.", options: ["True", "False"], correctIndex: 1, category: "Football", difficulty: "easy" },
  { prompt: "Which competition is the top club trophy in African football?", options: ["CAF Champions League", "CAF Confederation Cup", "Arab Club Champions Cup", "African Nations Championship"], correctIndex: 0, category: "Football", difficulty: "medium" },
  { prompt: "Which Egyptian club has won the CAF Champions League the most times?", options: ["Zamalek", "Al Ahly", "Pyramids FC", "Ismaily"], correctIndex: 1, category: "Football", difficulty: "medium" },
  { type: "short_text", prompt: "How many minutes does a standard match last, before stoppage time?", correctText: "90", category: "Football", difficulty: "easy" },
  { prompt: "A yellow card is:", options: ["A dismissal", "A caution", "A penalty", "An offside call"], correctIndex: 1, category: "Football", difficulty: "easy" },
  { type: "true_false", prompt: "A player can be offside directly from a throw-in.", options: ["True", "False"], correctIndex: 1, category: "Football", difficulty: "hard", explanation: "There is no offside from a throw-in." },
  { prompt: "Who won the 2022 FIFA World Cup?", options: ["France", "Brazil", "Argentina", "Croatia"], correctIndex: 2, category: "Football", difficulty: "easy" },
  { prompt: "How many penalties does each side take in a shoot-out before sudden death?", options: ["3", "4", "5", "6"], correctIndex: 2, category: "Football", difficulty: "medium" },
];

/**
 * Two of these read their answer off the data above rather than repeating a
 * number — a count written twice is a count that goes stale.
 */
const TRIVIA_MIXED = [
  { prompt: "ActiveX's motto starts with which three words?", options: ["You didn't quit", "Train like champions", "Never stop moving", "One club, one goal"], correctIndex: 0, category: "Club History", difficulty: "easy" },
  { type: "short_text", prompt: "How many departments does ActiveX run?", correctText: String(DEPARTMENTS.length), category: "Club History", difficulty: "easy" },
  { prompt: "Which city hosted the 2024 Summer Olympics?", options: ["Tokyo", "Paris", "Los Angeles", "Rio de Janeiro"], correctIndex: 1, category: "Olympics", difficulty: "easy" },
  { prompt: "How many rings are on the Olympic flag?", options: ["4", "5", "6", "7"], correctIndex: 1, category: "Olympics", difficulty: "easy" },
  { type: "true_false", prompt: "The first modern Olympic Games were held in 1896.", options: ["True", "False"], correctIndex: 0, category: "Olympics", difficulty: "medium" },
  { prompt: "Which sport calls a score of zero \"love\"?", options: ["Squash", "Tennis", "Badminton", "Padel"], correctIndex: 1, category: "General Sports", difficulty: "easy" },
  { prompt: "A three-point shot in basketball is worth how many points?", options: ["1", "2", "3", "4"], correctIndex: 2, category: "Basketball", difficulty: "easy" },
  { prompt: "How many volleyball players are on court per side?", options: ["5", "6", "7", "8"], correctIndex: 1, category: "General Sports", difficulty: "medium" },
  { type: "true_false", prompt: "A marathon is 42.195 kilometres.", options: ["True", "False"], correctIndex: 0, category: "General Sports", difficulty: "medium" },
  { prompt: "Which of these was NOT on the Paris 2024 programme?", options: ["Breaking", "Padel", "Skateboarding", "Surfing"], correctIndex: 1, category: "Olympics", difficulty: "hard" },
  { type: "short_text", prompt: "How many weeks in a row does the Iron Streak badge take?", correctText: String(BADGES.find((b) => b.slug === "iron-streak").condition.gte), category: "Club History", difficulty: "medium" },
  { prompt: "Which of these is a real ActiveX department?", options: ["Logistics", "Media & Design", "Finance", "Operations"], correctIndex: 1, category: "Club History", difficulty: "easy" },
];

const code = (n = 6) => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: n }, () => a[Math.floor(Math.random() * a.length)]).join("");
};
const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
const days = (n) => new Date(Date.now() + n * 86400000);
/** A date at a fixed hour, so a session reads 6 PM whenever you seed. */
const at = (date, hour, minute = 0) => {
  const d = new Date(date);
  d.setHours(hour, minute, 0, 0);
  return d;
};
const oid = () => new mongoose.Types.ObjectId();

/**
 * One pseudo-random stream with a fixed start: scores, turnout and trivia
 * answers come out the same on every machine, so a screenshot keeps matching.
 */
let rngState = 20260101;
const rnd = () => ((rngState = (rngState * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (arr) => arr[int(0, arr.length - 1)];
/** The level a lifetime XP total earns, read off the LEVELS table above. */
const levelFor = (xp) => [...LEVELS].reverse().find((l) => xp >= l.minXp).key;

async function main() {
  console.log("\n  Connecting to MongoDB…");
  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;
  console.log(`  Connected to "${mongoose.connection.name}".\n`);

  const col = (name) => db.collection(name);

  /* Departments */
  let created = 0;
  for (const [i, d] of DEPARTMENTS.entries()) {
    const res = await col("departments").updateOne(
      { slug: d.slug },
      { $setOnInsert: { ...d, order: i, archived: false, coverImage: "", createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true },
    );
    if (res.upsertedCount) created++;
  }
  console.log(`  Departments: ${created} created, ${DEPARTMENTS.length - created} already there.`);

  const depts = await col("departments").find({}).toArray();

  /* Badges */
  created = 0;
  for (const [i, b] of BADGES.entries()) {
    const res = await col("badges").updateOne(
      { slug: b.slug },
      { $setOnInsert: { ...b, order: i, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true },
    );
    if (res.upsertedCount) created++;
  }
  console.log(`  Badges: ${created} created, ${BADGES.length - created} already there.`);

  /* Settings */
  await col("settings").updateOne(
    { key: "global" },
    {
      $setOnInsert: {
        key: "global",
        clubName: "ActiveX",
        tagline: "You didn't QUIT. You paused.",
        about: "",
        foundedYear: 0,
        logoUrl: "",
        stampUrl: "",
        socials: {},
        applicationsOpen: true,
        currentCycle: "",
        maintenanceMode: false,
        xpRules: XP_RULES,
        levels: LEVELS,
        features: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );
  console.log("  Settings: ready.");

  /* Season */
  const seasonName = `${new Date().getFullYear()} Season`;
  await col("seasons").updateOne(
    { slug: slugify(seasonName) },
    {
      $setOnInsert: {
        name: seasonName,
        slug: slugify(seasonName),
        // The demo history runs months back, and the Trivia Cup only counts
        // nights that opened inside the active season.
        startsAt: DEMO ? days(-120) : new Date(),
        endsAt: null,
        active: true,
        archivedLeaderboard: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  );
  console.log(`  Season "${seasonName}": ready.`);

  /* ── The two accounts an empty club starts with ───────────────
     A President to run it, and an Admin Dev to keep the site standing.
     Both are club-wide, so neither carries a department. */

  const blankAccount = (over) => ({
    membership: "department",
    department: null,
    status: "active",
    studentId: "",
    phone: "",
    faculty: "",
    major: "",
    academicYear: "",
    dateOfBirth: null,
    gender: "",
    avatar: "",
    bio: "",
    sportBackground: { hasPracticed: false, sports: [], yearsExperience: 0, level: "", stillPracticing: false, achievements: "", interestedIn: [] },
    skills: [],
    interests: [],
    xpLifetime: 0,
    xpSeason: 0,
    levelKey: "rookie",
    streakWeeks: 0,
    longestStreak: 0,
    freezeTokens: 0,
    lastQualifyingWeek: "",
    volunteerHours: 0,
    attendanceCount: 0,
    qrCode: `AX-${code(8)}`,
    internalNotes: "",
    referredBy: null,
    joinedAt: new Date(),
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  });

  /* President account */
  const presidentEmail = "president@miuegypt.edu.eg";
  let presidentPassword = null;
  const existing = await col("users").findOne({ email: presidentEmail });

  if (!existing) {
    presidentPassword = `AX-${code(8)}`;
    await col("users").insertOne(
      blankAccount({
        name: "Club President",
        username: "president",
        email: presidentEmail,
        passwordHash: await bcrypt.hash(presidentPassword, 10),
        role: "president",
        mustChangePassword: true,
      }),
    );
  }

  /* Admin Dev account — the maintainer's own way in, so fixing the site never
     means borrowing the President's login. It holds every permission and can
     edit any account, so it is the one account nobody else can touch. */
  const devEmail = (DEV_EMAIL || "dev@miuegypt.edu.eg").trim().toLowerCase();
  let devPassword = null;
  const existingDev = await col("users").findOne({ email: devEmail });

  if (!existingDev) {
    const chosen = Boolean(DEV_PASSWORD && DEV_PASSWORD.length >= 8);
    devPassword = chosen ? DEV_PASSWORD : `AX-DEV-${code(10)}`;
    await col("users").insertOne(
      blankAccount({
        name: "Admin Dev",
        username: "dev",
        email: devEmail,
        passwordHash: await bcrypt.hash(devPassword, 10),
        role: "dev",
        // No forced change: this account is meant to be signed into directly.
        mustChangePassword: false,
      }),
    );
    // A password you set yourself does not need printing back at you.
    if (chosen) devPassword = null;
    console.log(`  Admin Dev account: created (${devEmail}).`);
  } else if (existingDev.role !== "dev") {
    // The email already belongs to an ordinary account: promote it rather
    // than fail on the unique index.
    await col("users").updateOne(
      { _id: existingDev._id },
      { $set: { role: "dev", department: null, membership: "department", updatedAt: new Date() } },
    );
    console.log(`  Admin Dev account: ${devEmail} promoted to Admin Dev.`);
  } else {
    console.log(`  Admin Dev account: already there (${devEmail}).`);
  }

  /* Demo content */
  if (DEMO) {
    /* An intake needs a name to file itself under. */
    await col("settings").updateOne(
      { key: "global", $or: [{ currentCycle: "" }, { currentCycle: { $exists: false } }] },
      { $set: { currentCycle: "Fall 2026", updatedAt: new Date() } },
    );

    const eventCount = await col("clubevents").countDocuments();
    if (eventCount === 0) {
      const types = ["training", "match", "workshop", "volunteering", "social"];
      const venues = ["MIU Main Field", "MIU Indoor Court", "Lecture Hall B2", "Student Hub"];
      const titles = [
        "Football Training",
        "Basketball Night",
        "Nutrition Workshop",
        "Campus Clean-Up",
        "Season Social",
      ];

      const makeEvent = (title, startsAt, i, status) => ({
        title,
        slug: `${slugify(title)}-${code(4).toLowerCase()}`,
        description: "Auto-generated sample event. Edit or delete it from the admin.",
        type: types[i % types.length],
        status,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 2 * 3600000),
        venue: venues[i % venues.length],
        mapUrl: "",
        capacity: 30 + (i % 10) * 2,
        registrationOpensAt: null,
        registrationClosesAt: null,
        membersOnly: true,
        coverImage: "",
        gallery: [],
        tags: ["sample"],
        xpValue: 50,
        countsForStreak: true,
        volunteerEvent: types[i % types.length] === "volunteering",
        checkInCode: code(6),
        checkInOpensMinutesBefore: 30,
        recurrenceGroup: "",
        createdBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Five coming up, five from the past few days.
      const events = Array.from({ length: 10 }, (_, i) =>
        makeEvent(`${titles[i % 5]} ${i + 1}`, at(days(i < 5 ? i + 2 : -(i - 3)), 18), i, "published"),
      );

      /*
       * Then one a week going back four months, so attendance has somewhere to
       * live: the streak strip reads 7 weeks back, the member heatmap 26, and
       * the admin XP chart 180 days. With only this week in the database all
       * three of those render flat.
       */
      const history = Array.from({ length: 16 }, (_, i) =>
        makeEvent(`${titles[i % 5]} — week ${i + 1}`, at(days(-(17 - i) * 7), 18), i, "completed"),
      );

      await col("clubevents").insertMany([...events, ...history]);
      console.log(`  Demo: ${events.length + history.length} events created (${history.length} historical).`);
    }

    const memberCount = await col("users").countDocuments({ role: "member" });
    if (memberCount === 0) {
      /*
       * Forty, not a dozen: the league below fields ten squads, and a squad
       * with one player credits every goal it scores to the same person.
       * The first twelve are the board, in the order the leaderboard shows.
       */
      const names = [
        "Youssef Hassan", "Nour El-Sayed", "Omar Khaled", "Mariam Fathy",
        "Karim Adel", "Salma Ibrahim", "Ahmed Tarek", "Farida Mostafa",
        "Ziad Nabil", "Laila Samir", "Hana Sherif", "Mohamed Essam",
        "Aya Mahmoud", "Seif El-Din", "Rana Gamal", "Tarek Aboul-Fotouh",
        "Malak Hany", "Yasmin Reda", "Khaled Mansour", "Dina Ashraf",
        "Mostafa Lotfy", "Habiba Zaki", "Amr Sobhy", "Jana Kamel",
        "Marwan Ezzat", "Nada Shalaby", "Bassel Rifaat", "Sara Wahba",
        "Hossam Galal", "Menna Allah Ayman", "Adham Fawzy", "Reem Bakr",
        "Sherif Nagy", "Alia Mounir", "Mazen Abdel-Rahman", "Toqa Saleh",
        "Fady Rizk", "Nourhan Eid", "Kareem Dawoud", "Lina Shoukry",
      ];
      const hash = await bcrypt.hash("activex2026", 10);
      // Every seventh plain member joined as a delegate: in the club, with
      // full access, but in no department.
      const isDelegate = (i) => i >= 7 && i % 7 === 0;
      const docs = names.map((name, i) => ({
        name,
        username: slugify(name).replace(/-/g, "."),
        email: `${slugify(name).replace(/-/g, ".")}@miuegypt.edu.eg`,
        passwordHash: hash,
        role: i === 0 ? "vice_president" : i < 7 ? (i % 3 === 0 ? "head" : "co_head") : "member",
        membership: isDelegate(i) ? "delegate" : "department",
        department: i === 0 || isDelegate(i) ? null : depts[i % depts.length]._id,
        status: "active",
        studentId: `2023/${10000 + i * 41}`,
        phone: "",
        faculty: "",
        major: "",
        academicYear: "",
        dateOfBirth: null,
        gender: "",
        avatar: "",
        bio: "",
        sportBackground: { hasPracticed: i % 2 === 0, sports: i % 2 === 0 ? ["Football"] : [], yearsExperience: i % 5, level: "casual", stillPracticing: false, achievements: "", interestedIn: [] },
        skills: [],
        interests: ["Football"],
        xpLifetime: 9400 - i * 230,
        xpSeason: 3400 - i * 80,
        levelKey: levelFor(9400 - i * 230),
        streakWeeks: Math.max(0, 9 - i),
        longestStreak: Math.max(1, 12 - i),
        freezeTokens: 1,
        lastQualifyingWeek: "",
        volunteerHours: Math.max(0, 22 - i),
        attendanceCount: Math.max(4, 40 - i),
        qrCode: `AX-${code(8)}`,
        internalNotes: "",
        referredBy: null,
        joinedAt: days(-320 + i * 7),
        lastLoginAt: null,
        mustChangePassword: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      // Only one Head per department.
      const headsSeen = new Set();
      for (const d of docs) {
        if (d.role !== "head") continue;
        const key = String(d.department);
        if (headsSeen.has(key)) d.role = "co_head";
        else headsSeen.add(key);
      }

      await col("users").insertMany(docs);
      console.log(`  Demo: ${docs.length} members created (password: activex2026).`);
    }

    const annCount = await col("announcements").countDocuments();
    if (annCount === 0) {
      await col("announcements").insertMany([
        {
          title: "Welcome to the new ActiveX platform",
          body: "Register for sessions, scan in at the door, and watch your XP climb. Your streak runs Saturday to Friday.",
          image: "",
          audience: "club",
          departments: [],
          pinned: true,
          publishAt: new Date(),
          expiresAt: null,
          author: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      console.log("  Demo: announcement created.");
    }

    /* ── The club in motion ───────────────────────────────────────
       Everything below hangs off the members and the active season, and
       every section is guarded on its own collection being empty, so a
       re-run tops up what is missing without duplicating what is there. */

    const members = await col("users")
      .find({ email: { $nin: [presidentEmail, devEmail] }, role: { $ne: "dev" } })
      .sort({ xpLifetime: -1 })
      .toArray();
    const season = await col("seasons").findOne({ active: true });
    const seasonId = season?._id ?? null;
    const stamp = () => ({ createdAt: new Date(), updatedAt: new Date() });

    /** Collected as we go, written once at the end. */
    const ledger = [];
    const xp = (user, amount, ruleKey, reason, sourceType, sourceId, createdAt) => {
      ledger.push({
        user, amount, reason, ruleKey, sourceType, sourceId,
        season: seasonId, awardedBy: null, createdAt,
      });
    };

    /* Registrations, check-ins, and the XP they earned */
    if (members.length && (await col("registrations").countDocuments()) === 0) {
      const all = await col("clubevents").find({}).sort({ startsAt: 1 }).toArray();
      const now = new Date();
      const registrations = [];
      const attendances = [];

      for (const [i, ev] of all.entries()) {
        const past = ev.startsAt < now;
        // Roughly five in seven sign up, and it is a different five each time.
        const signedUp = members.filter((_, j) => (i * 3 + j * 5) % 7 < 5).slice(0, ev.capacity);

        for (const [k, m] of signedUp.entries()) {
          const showedUp = past && (i + k) % 5 !== 0;
          registrations.push({
            event: ev._id,
            user: m._id,
            status: past ? (showedUp ? "attended" : "no_show") : "registered",
            waitlistPosition: 0,
            registeredAt: new Date(ev.startsAt.getTime() - int(2, 9) * 86400000),
            ...stamp(),
          });
          if (!showedUp) continue;

          // Minutes either side of kick-off: early birds, and a few stragglers
          // the door had to wave through by hand.
          const offset = int(-12, 22);
          const checkedInAt = new Date(ev.startsAt.getTime() + offset * 60000);
          const hours = ev.volunteerEvent ? int(2, 4) : 0;
          attendances.push({
            event: ev._id,
            user: m._id,
            checkedInAt,
            method: offset > 15 ? "manual" : "qr_member",
            checkedInBy: null,
            overrideReason: "",
            late: offset > 10,
            volunteerHours: hours,
            ...stamp(),
          });
          xp(m._id, ev.xpValue, "attend_session", `Checked in: ${ev.title}`, "event", ev._id, checkedInAt);
          if (hours) {
            xp(m._id, hours * XP_RULES.volunteer_hour, "volunteer_hour", `${hours} volunteer hours: ${ev.title}`, "event", ev._id, checkedInAt);
          }
        }
      }

      await col("registrations").insertMany(registrations);
      if (attendances.length) await col("attendances").insertMany(attendances);

      /*
       * A member record keeps its own running totals, and the dashboard shows
       * them next to the check-ins themselves — so they have to agree. These
       * are the only two numbers on the member that the rows above can prove.
       */
      const tally = new Map();
      for (const a of attendances) {
        const t = tally.get(String(a.user)) ?? { count: 0, hours: 0 };
        t.count++;
        t.hours += a.volunteerHours;
        tally.set(String(a.user), t);
      }
      await col("users").bulkWrite(
        members.map((m) => {
          const t = tally.get(String(m._id)) ?? { count: 0, hours: 0 };
          return {
            updateOne: {
              filter: { _id: m._id },
              update: { $set: { attendanceCount: t.count, volunteerHours: t.hours } },
            },
          };
        }),
      );

      console.log(`  Demo: ${registrations.length} registrations, ${attendances.length} check-ins.`);
    }

    /* Sponsors */
    if ((await col("sponsors").countDocuments()) === 0) {
      await col("sponsors").insertMany(
        SPONSORS.map((s, i) => ({
          ...s,
          logo: "",
          url: "#",
          contactPhone: "",
          contractStart: days(-150),
          contractEnd: days(215),
          membersOnlyOffer: Boolean(s.offerCode),
          impressions: int(400, 2600),
          clicks: int(20, 180),
          order: i,
          active: true,
          ...stamp(),
        })),
      );
      console.log(`  Demo: ${SPONSORS.length} sponsors created.`);
    }

    /* The league, the cup, and the bracket still taking entries */
    if (members.length && (await col("tournaments").countDocuments()) === 0) {
      const academyId = oid();
      const cupId = oid();
      const padelId = oid();

      const tournamentDefaults = {
        logo: "", coverImage: "", season: seasonId, soloEntry: false,
        registrationOpensAt: null, registrationClosesAt: null, rosterLockAt: null,
        pointsWin: 3, pointsDraw: 1, pointsLoss: 0,
        tiebreakers: ["goal_difference", "goals_for", "head_to_head"],
        groupCount: 2, advancePerGroup: 2, matchDuration: 60,
        venues: [], rules: "", seeding: "manual",
        published: true, champion: null, createdBy: null,
      };

      await col("tournaments").insertMany([
        {
          ...tournamentDefaults,
          _id: academyId,
          name: "The Comeback Athlete Academy",
          slug: "comeback-athlete-academy",
          sport: "Football",
          format: "league",
          status: "running",
          teamSize: 7,
          maxTeams: LEAGUE_TEAMS.length,
          startsAt: days(-21),
          matchDuration: 70,
          venues: ["MIU Main Field"],
          description:
            "The flagship programme. Ten faculty squads, a full round-robin, one trophy — and a route back for anyone who stepped away.",
          rules:
            "Seven a side, two halves of 35 minutes. Three points for a win, one for a draw. Rosters lock the day before matchday one.",
          ...stamp(),
        },
        {
          ...tournamentDefaults,
          _id: cupId,
          name: "Basketball Knockout Cup",
          slug: "basketball-knockout-cup",
          sport: "Basketball",
          format: "knockout",
          status: "running",
          teamSize: 5,
          maxTeams: CUP_TEAMS.length,
          startsAt: days(-10),
          matchDuration: 40,
          venues: ["MIU Indoor Court"],
          description: "Eight teams, single elimination, decided in one weekend.",
          rules: "Four quarters of ten minutes. A tie goes to a three-minute overtime.",
          ...stamp(),
        },
        {
          ...tournamentDefaults,
          _id: padelId,
          name: "Padel Doubles Open",
          slug: "padel-doubles-open",
          sport: "Padel",
          format: "knockout",
          status: "registration",
          teamSize: 2,
          maxTeams: 16,
          startsAt: days(18),
          registrationOpensAt: days(-4),
          registrationClosesAt: days(12),
          rosterLockAt: days(14),
          venues: ["MIU Padel Courts"],
          description: "Open doubles bracket. Register as a pair.",
          rules: "Best of three sets, golden point at 40-40.",
          ...stamp(),
        },
      ]);

      const teamDefaults = { logo: "", group: "", eliminated: false };
      const squad = (t, i, tournament, approved) => ({
        ...teamDefaults,
        _id: oid(),
        tournament,
        name: t.name,
        color: t.color,
        captain: null,
        players: [],
        approved,
        seed: i + 1,
        ...stamp(),
      });

      const leagueTeams = LEAGUE_TEAMS.map((t, i) => squad(t, i, academyId, true));
      const cupTeams = CUP_TEAMS.map((t, i) => squad(t, i, cupId, true));

      /*
       * The demo club has a dozen members and the academy has ten squads, so
       * everyone gets exactly one shirt and some squads field a single player.
       * Thin, but honest: the goals below are only ever credited to a player
       * who is actually on the team that scored.
       */
      for (const teams of [leagueTeams, cupTeams]) {
        members.forEach((m, j) => {
          const t = teams[j % teams.length];
          t.players.push(m._id);
          if (!t.captain) t.captain = m._id;
        });
      }

      /* Entries waiting on the board, named after the pair that entered. */
      const padelTeams = Array.from({ length: Math.min(5, Math.floor(members.length / 2)) }, (_, i) => {
        const pair = [members[i * 2], members[i * 2 + 1]];
        return {
          ...teamDefaults,
          _id: oid(),
          tournament: padelId,
          name: pair.map((m) => m.name.split(" ").pop()).join(" & "),
          color: "#4C9F70",
          captain: pair[0]._id,
          players: pair.map((m) => m._id),
          approved: false,
          seed: 0,
          ...stamp(),
        };
      });

      const playersOf = new Map([...leagueTeams, ...cupTeams].map((t) => [String(t._id), t.players]));
      const nameOf = new Map([...leagueTeams, ...cupTeams].map((t) => [String(t._id), t.name]));
      const matchDefaults = {
        group: "", nextMatch: null, nextSlot: 0, events: [], mvp: null,
        mvpVotingOpen: false, mvpVotingClosesAt: null, notes: "", photos: [],
      };
      const matches = [];

      const creditWin = (teamId, label, matchId, when) => {
        for (const p of playersOf.get(String(teamId)) ?? []) {
          xp(p, XP_RULES.match_win, "match_win", `Won ${label}`, "match", matchId, when);
        }
      };

      /** Goals and the odd assist, credited to the scoring side's own players. */
      const goalEvents = (teamId, goals) => {
        const roster = playersOf.get(String(teamId));
        const out = [];
        for (let g = 0; g < goals; g++) {
          const minute = int(1, 70);
          out.push({ _id: oid(), minute, type: "goal", player: pick(roster), team: teamId, note: "" });
          if (roster.length > 1 && rnd() < 0.45) {
            out.push({ _id: oid(), minute, type: "assist", player: pick(roster), team: teamId, note: "" });
          }
        }
        return out;
      };

      /*
       * Circle method: nine matchdays in which every squad meets every other
       * one once. Seven are played, the last two are still to come — which is
       * what "running" has to mean for the standings to be worth reading.
       */
      const strength = new Map(leagueTeams.map((t, i) => [String(t._id), leagueTeams.length - i]));
      const rotation = leagueTeams.map((t) => t._id);

      for (let r = 0; r < rotation.length - 1; r++) {
        const played = r < 7;
        const scheduledAt = played ? at(days(-21 + r * 3), 19) : at(days(4 + (r - 7) * 7), 19);

        for (let i = 0; i < rotation.length / 2; i++) {
          const home = rotation[i];
          const away = rotation[rotation.length - 1 - i];
          const favoured = strength.get(String(home)) > strength.get(String(away));
          const homeScore = played ? int(0, 2) + (favoured ? 1 : 0) : null;
          const awayScore = played ? int(0, 2) + (favoured ? 0 : 1) : null;
          const winner = !played || homeScore === awayScore ? null : homeScore > awayScore ? home : away;
          const matchId = oid();
          const label = `${nameOf.get(String(home))} vs ${nameOf.get(String(away))}`;

          matches.push({
            ...matchDefaults,
            _id: matchId,
            tournament: academyId,
            round: r + 1,
            roundLabel: `Matchday ${r + 1}`,
            bracketSlot: i + 1,
            homeTeam: home,
            awayTeam: away,
            homeScore,
            awayScore,
            winner,
            scheduledAt,
            venue: "MIU Main Field",
            status: played ? "finished" : "scheduled",
            events: played ? [...goalEvents(home, homeScore), ...goalEvents(away, awayScore)] : [],
            mvp: winner ? pick(playersOf.get(String(winner))) : null,
            ...stamp(),
          });

          if (winner) creditWin(winner, label, matchId, scheduledAt);
        }

        // Rotate everything but the first squad — that is the whole trick.
        rotation.splice(1, 0, rotation.pop());
      }

      /* The cup: quarters and semis played, the final still to come. */
      const finalId = oid();
      const semiIds = [oid(), oid()];
      const cupScore = () => {
        const w = int(58, 78);
        return [w, w - int(3, 16)];
      };
      const cupMatch = (id, round, roundLabel, slot, home, away, when, extra) => {
        const [w, l] = cupScore();
        away.eliminated = true;
        const label = `${home.name} vs ${away.name}`;
        matches.push({
          ...matchDefaults,
          _id: id,
          tournament: cupId,
          round,
          roundLabel,
          bracketSlot: slot,
          homeTeam: home._id,
          awayTeam: away._id,
          homeScore: w,
          awayScore: l,
          winner: home._id,
          scheduledAt: when,
          venue: "MIU Indoor Court",
          status: "finished",
          mvp: pick(home.players),
          ...extra,
          ...stamp(),
        });
        creditWin(home._id, label, id, when);
        return home;
      };

      // Higher seed goes through, so the bracket reads the way a seeded
      // bracket should: 1v8, 4v5, 3v6, 2v7.
      const quarterWinners = [[0, 7], [3, 4], [2, 5], [1, 6]].map(([a, b], i) =>
        cupMatch(
          oid(), 1, "Quarter-final", i + 1, cupTeams[a], cupTeams[b],
          at(days(-10), 17 + i),
          { nextMatch: semiIds[Math.floor(i / 2)], nextSlot: i % 2 },
        ),
      );

      const finalists = [[0, 1], [2, 3]].map(([a, b], i) =>
        cupMatch(
          semiIds[i], 2, "Semi-final", i + 1, quarterWinners[a], quarterWinners[b],
          at(days(-6), 18 + i * 2),
          { nextMatch: finalId, nextSlot: i },
        ),
      );

      matches.push({
        ...matchDefaults,
        _id: finalId,
        tournament: cupId,
        round: 3,
        roundLabel: "Final",
        bracketSlot: 1,
        homeTeam: finalists[0]._id,
        awayTeam: finalists[1]._id,
        homeScore: null,
        awayScore: null,
        winner: null,
        scheduledAt: at(days(3), 19),
        venue: "MIU Indoor Court",
        status: "scheduled",
        ...stamp(),
      });

      await col("teams").insertMany([...leagueTeams, ...cupTeams, ...padelTeams]);
      await col("matches").insertMany(matches);
      console.log(
        `  Demo: 3 tournaments, ${leagueTeams.length + cupTeams.length + padelTeams.length} teams, ${matches.length} matches.`,
      );
    }

    /* Trivia: one night closed and published, one on the way */
    if (members.length && (await col("quizzes").countDocuments()) === 0) {
      /** Fill in the defaults the question subdocument expects. */
      const questions = (qs) =>
        qs.map((q) => ({
          _id: oid(),
          type: "multiple_choice",
          image: "",
          options: [],
          correctIndex: 0,
          correctText: "",
          points: 100,
          category: "",
          difficulty: "medium",
          explanation: "",
          ...q,
        }));

      const quizDefaults = {
        coverImage: "", season: seasonId, timeLimitSeconds: 600, attemptsAllowed: 1,
        shuffleQuestions: true, shuffleOptions: true, speedBonus: true,
        showAnswersAfterClose: true,
        xpParticipate: XP_RULES.trivia_participate,
        xpWin: XP_RULES.trivia_win,
        createdBy: null,
      };

      const night3 = {
        ...quizDefaults,
        _id: oid(),
        title: "Trivia Night #3",
        slug: "trivia-night-3",
        description: "Football special.",
        opensAt: at(days(-7), 20),
        closesAt: at(days(-7), 23),
        questions: questions(TRIVIA_FOOTBALL),
        status: "published",
        resultsPublishedAt: at(days(-6), 12),
        ...stamp(),
      };

      const night4 = {
        ...quizDefaults,
        _id: oid(),
        title: "Trivia Night #4",
        slug: "trivia-night-4",
        description: "Club history, the Olympics, and a few curveballs.",
        opensAt: at(days(1), 20),
        closesAt: at(days(1), 23),
        questions: questions(TRIVIA_MIXED),
        status: "scheduled",
        resultsPublishedAt: null,
        ...stamp(),
      };

      await col("quizzes").insertMany([night3, night4]);

      /*
       * Night #3 is closed and its results are out, so it needs played
       * attempts or the leaderboard it promises is empty. Members who are
       * higher up the club leaderboard get more of them right, which is what
       * makes the scoreboard read like a scoreboard.
       */
      const attempts = members.slice(0, 22).map((m, j) => {
        const answers = {};
        let correctCount = 0;
        let score = 0;
        // Two in ten questions for the weakest player, nine in ten for the
        // strongest — a spread, so the board has a top and a bottom.
        const skill = 9 - (j % 8);

        night3.questions.forEach((q, k) => {
          const right = (j * 7 + k * 3) % 10 < skill;
          answers[String(q._id)] =
            q.type === "short_text"
              ? right ? q.correctText : "no idea"
              : right ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
          if (right) {
            correctCount++;
            score += q.points;
          }
        });

        const timeTakenSeconds = int(170, 560);
        // Finishing early is worth up to a fifth of what you scored.
        score += Math.round(
          (score * (night3.timeLimitSeconds - timeTakenSeconds)) / night3.timeLimitSeconds / 5,
        );
        const submittedAt = new Date(night3.opensAt.getTime() + int(4, 160) * 60000);

        return {
          quiz: night3._id,
          user: m._id,
          startedAt: new Date(submittedAt.getTime() - timeTakenSeconds * 1000),
          submittedAt,
          answers,
          questionOrder: night3.questions.map((q) => String(q._id)),
          correctCount,
          score,
          timeTakenSeconds,
          scored: true,
          ...stamp(),
        };
      });

      await col("quizattempts").insertMany(attempts);

      for (const a of attempts) {
        xp(a.user, night3.xpParticipate, "trivia_participate", `${night3.title}: played`, "quiz", night3._id, a.submittedAt);
      }
      const champion = [...attempts].sort(
        (a, b) => b.score - a.score || a.timeTakenSeconds - b.timeTakenSeconds,
      )[0];
      xp(champion.user, night3.xpWin, "trivia_win", `${night3.title}: topped the board`, "quiz", night3._id, night3.resultsPublishedAt);

      console.log(`  Demo: 2 trivia nights, ${attempts.length} attempts on the closed one.`);
    }


    /* ── The intake ───────────────────────────────────────────────
       A cycle mid-flight: ten candidates spread across the four review
       stages with nobody decided yet, plus last cycle's two already
       settled. That gives the Pending / Accepted / Rejected tabs, the
       accept rate, the interview diary and the whole accept-and-activate
       path something real to work on. */
    if ((await col("applications").countDocuments({ tags: "sample" })) === 0) {
      const applicantHash = await bcrypt.hash("activex2026", 10);
      const board = members.filter((m) => m.role !== "member");
      const reviewer = (i) => board[i % board.length]?._id ?? null;

      const CANDIDATES = [
        { name: "Yara Abdelaziz", faculty: "Mass Communication", major: "Journalism", year: "Sophomore", skills: ["Photography", "Social media"], sports: ["Volleyball"] },
        { name: "Omar Shawky", faculty: "Engineering", major: "Mechatronics", year: "Junior", skills: ["Event logistics", "Leadership"], sports: ["Football"] },
        { name: "Nadine Fouad", faculty: "Business Administration", major: "Marketing", year: "Freshman", skills: ["Copywriting", "Social media"], sports: ["Gym"] },
        { name: "Mostafa Helmy", faculty: "Computer Science", major: "Software", year: "Senior", skills: ["Web / tech", "Excel / data"], sports: ["Basketball"] },
        { name: "Salma Darwish", faculty: "Pharmacy", major: "Clinical Pharmacy", year: "Junior", skills: ["Public speaking", "Leadership"], sports: ["Padel", "Tennis"] },
        { name: "Kareem Yassin", faculty: "Mass Communication", major: "Advertising", year: "Sophomore", skills: ["Videography", "Video editing"], sports: ["Football"] },
        { name: "Mai Soliman", faculty: "Alsun (Languages)", major: "Translation", year: "Freshman", skills: ["Copywriting"], sports: ["Ping Pong"] },
        { name: "Zeyad Raafat", faculty: "Engineering", major: "Civil", year: "Senior", skills: ["Event logistics", "Sponsorship / sales"], sports: ["Hyrox", "Gym"] },
        { name: "Hagar Mamdouh", faculty: "Dentistry", major: "Dentistry", year: "Sophomore", skills: ["Graphic design"], sports: ["Volleyball"] },
        { name: "Ali Badawy", faculty: "Business Administration", major: "Finance", year: "Junior", skills: ["Excel / data", "Sponsorship / sales"], sports: ["Basketball"] },
        { name: "Tasneem Fahmy", faculty: "Computer Science", major: "Data Science", year: "Freshman", skills: ["Excel / data", "Web / tech"], sports: ["Martial Arts"] },
        { name: "Marco Nabil", faculty: "Oral & Dental Medicine", major: "Dentistry", year: "Senior", skills: ["Photography", "Video editing"], sports: ["Football", "Padel"] },
      ];

      const WHY_CLUB = [
        "I spent two years playing football without ever representing anything. ActiveX looks like the place where showing up actually counts for something.",
        "I want to run events, not just attend them. The way you publish a calendar and track who turns up is exactly the kind of organisation I want to learn.",
        "Half my friends are in ActiveX and every week they come back talking about it. I would rather be in the photos than looking at them.",
        "I am trying to build a portfolio before I graduate, and shooting real sessions beats staging shots at home.",
        "I stopped training after school and I have been looking for a reason to start again. A streak I can lose is a good reason.",
        "I like the part nobody volunteers for: booking the venue, chasing the equipment, making sure it actually happens.",
      ];
      const WHY_DEPT = [
        "It is the part of the club I would still do for free on a Thursday night.",
        "My coursework already pushes me this way, so I would be useful from week one rather than week ten.",
        "I have done it at school level and I want to see how it works when the stakes are a little higher.",
        "I asked around about which team needs hands the most and this was the answer I kept getting.",
      ];
      const EXPERIENCE = [
        "School team captain for two years, plus a student-council events committee.",
        "No club experience yet. This would be my first.",
        "Ran the social media for a small family business for a year.",
      ];
      const NOTES = [
        "Answers read like they actually visited a session. Worth an interview.",
        "Strong on paper, but the hours look optimistic for a senior year.",
        "Second choice fits better than the first. Flagging for the heads.",
        "Portfolio is better than the write-up. Let the work speak at interview.",
      ];

      const DAY_NAMES = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
      const availabilityFor = (i) =>
        DAY_NAMES.filter((_, d) => (d + i) % 3 !== 0).map(
          (day, n) => `${day} ${["Afternoon", "Evening"][(n + i) % 2]}`,
        );

      /*
       * Stage and decision are separate axes: a candidate can sit at
       * "interviewed" and still be undecided, which is the state the board
       * spends most of its time in. `interviewAt` is an absolute offset from
       * today, so three interviews sit in the diary ahead and three behind.
       */
      const PIPELINE = [
        { stage: "new", days: -2 },
        { stage: "new", days: -2 },
        { stage: "new", days: -4 },
        { stage: "under_review", days: -6 },
        { stage: "under_review", days: -7 },
        { stage: "interview_scheduled", days: -9, interviewAt: 2 },
        { stage: "interview_scheduled", days: -10, interviewAt: 4 },
        { stage: "interviewed", days: -13, interviewAt: -2, scored: true },
        { stage: "interviewed", days: -14, interviewAt: -3, scored: true },
        { stage: "interviewed", days: -15, interviewAt: -5, scored: true },
      ];

      const settingsDoc = await col("settings").findOne({ key: "global" });
      const cycle = settingsDoc?.currentCycle || "Fall 2026";

      const shells = [];
      const applications = [];
      const emailOf = (c) => `${slugify(c.name).replace(/-/g, ".")}@miuegypt.edu.eg`;
      const studentIdOf = (i) => `2026/${20100 + i * 17}`;
      const phoneOf = (i) => `+2010${String(10000000 + i * 374219).slice(0, 8)}`;
      const dobOf = (i) => new Date(2004 + (i % 3), (i * 5) % 12, 1 + (i % 27));
      const backgroundOf = (c, i) => ({
        hasPracticed: true,
        sports: c.sports,
        yearsExperience: 1 + (i % 6),
        level: ["casual", "school", "club"][i % 3],
        stillPracticing: i % 3 !== 0,
        achievements: "",
        interestedIn: c.sports,
      });

      /** The inactive shell account the public form creates at submit time. */
      const makeShell = (c, i) => {
        const id = oid();
        shells.push({
          _id: id,
          name: c.name,
          username: slugify(c.name).replace(/-/g, "."),
          email: emailOf(c),
          passwordHash: applicantHash,
          role: "member",
          status: "applicant",
          membership: "department",
          department: null,
          studentId: studentIdOf(i),
          phone: phoneOf(i),
          faculty: c.faculty,
          major: c.major,
          academicYear: c.year,
          dateOfBirth: dobOf(i),
          gender: i % 2 === 0 ? "female" : "male",
          avatar: "",
          bio: "",
          sportBackground: backgroundOf(c, i),
          skills: c.skills,
          interests: c.sports,
          xpLifetime: 0,
          xpSeason: 0,
          levelKey: levelFor(0),
          streakWeeks: 0,
          longestStreak: 0,
          freezeTokens: 1,
          lastQualifyingWeek: "",
          volunteerHours: 0,
          attendanceCount: 0,
          qrCode: `AX-${code(8)}`,
          internalNotes: "",
          referredBy: null,
          joinedAt: null,
          lastLoginAt: null,
          mustChangePassword: false,
          ...stamp(),
        });
        return id;
      };

      const makeApplication = (c, i, userId, submittedAt) => ({
        _id: oid(),
        reference: `AX-${code(6)}`,
        cycle,
        user: userId,
        name: c.name,
        email: emailOf(c),
        studentId: studentIdOf(i),
        phone: phoneOf(i),
        faculty: c.faculty,
        major: c.major,
        academicYear: c.year,
        dateOfBirth: dobOf(i),
        gender: i % 2 === 0 ? "female" : "male",
        choice1: depts[i % depts.length]._id,
        choice2: depts[(i + 1) % depts.length]._id,
        choice3: depts[(i + 2) % depts.length]._id,
        openToOther: i % 4 !== 0,
        openToDelegate: i % 3 !== 0,
        sportBackground: backgroundOf(c, i),
        previousExperience: EXPERIENCE[i % EXPERIENCE.length],
        skills: c.skills,
        portfolioUrl: c.skills.some((s) => /photo|video|design/i.test(s))
          ? `https://www.behance.net/${slugify(c.name)}`
          : "",
        cvUrl: "",
        hoursPerWeek: [3, 5, 8, 10][i % 4],
        availability: availabilityFor(i),
        whyActiveX: WHY_CLUB[i % WHY_CLUB.length],
        whyDepartment: WHY_DEPT[i % WHY_DEPT.length],
        heardFrom: ["Friend", "Instagram", "Club booth on campus", "University email"][i % 4],
        agreedToConduct: true,
        stage: "new",
        decision: "pending",
        decisionReason: "",
        decidedBy: null,
        decidedAt: null,
        reviewer: null,
        interviewAt: null,
        interviewers: [],
        interviewNotes: "",
        scoreCommunication: 0,
        scoreCommitment: 0,
        scoreSkills: 0,
        scoreCultureFit: 0,
        assignedDepartment: null,
        acceptedAs: "department",
        tags: ["sample"],
        comments: [],
        createdAt: submittedAt,
        updatedAt: submittedAt,
      });

      /* This cycle: still open, nobody decided. */
      PIPELINE.forEach((step, i) => {
        const c = CANDIDATES[i];
        const app = makeApplication(c, i, makeShell(c, i), days(step.days));
        app.stage = step.stage;

        if (step.stage !== "new") {
          app.reviewer = reviewer(i);
          app.comments = [
            { _id: oid(), author: reviewer(i), body: NOTES[i % NOTES.length], createdAt: days(step.days + 1) },
          ];
        }
        if (step.interviewAt !== undefined) {
          app.interviewAt = at(days(step.interviewAt), 17, 30);
          app.interviewers = [reviewer(i), reviewer(i + 1)].filter(Boolean);
        }
        if (step.scored) {
          app.scoreCommunication = 3 + (i % 3);
          app.scoreCommitment = 2 + (i % 4);
          app.scoreSkills = 3 + ((i + 1) % 3);
          app.scoreCultureFit = 3 + ((i + 2) % 3);
          app.interviewNotes =
            "Turned up early, knew what the club actually does, and asked about the streak rules unprompted. Happy either way on department.";
        }
        applications.push(app);
      });

      /* Last cycle: settled, so the decided tabs are not empty either. */
      const SETTLED = [
        { i: 10, decision: "accepted", track: "department", reason: "Clear fit for the first choice, and the strongest interview of the cycle." },
        { i: 11, decision: "rejected", track: "department", reason: "Could not commit the hours this semester. Encouraged to reapply next cycle." },
      ];
      SETTLED.forEach(({ i, decision, track, reason }, n) => {
        const c = CANDIDATES[i];
        const userId = makeShell(c, i);
        const app = makeApplication(c, i, userId, days(-150 + n * 3));
        const decidedAt = days(-138 + n * 3);

        app.cycle = "Spring 2026";
        app.stage = "interviewed";
        app.reviewer = reviewer(i);
        app.interviewAt = at(days(-140 + n * 3), 17, 30);
        app.interviewers = [reviewer(i)].filter(Boolean);
        app.interviewNotes = "Interviewed by HR and the department head.";
        app.scoreCommunication = decision === "accepted" ? 5 : 3;
        app.scoreCommitment = decision === "accepted" ? 4 : 2;
        app.scoreSkills = decision === "accepted" ? 4 : 3;
        app.scoreCultureFit = decision === "accepted" ? 5 : 3;
        app.decision = decision;
        app.decisionReason = reason;
        app.decidedBy = board[0]?._id ?? null;
        app.decidedAt = decidedAt;
        app.acceptedAs = track;
        app.assignedDepartment = decision === "accepted" ? depts[i % depts.length]._id : null;
        applications.push(app);

        /* An accepted application leaves an active member behind it. */
        if (decision === "accepted") {
          const shell = shells.find((s) => String(s._id) === String(userId));
          shell.status = "active";
          shell.membership = track;
          shell.department = track === "delegate" ? null : depts[i % depts.length]._id;
          shell.joinedAt = decidedAt;
        }
      });

      await col("users").insertMany(shells);
      await col("applications").insertMany(applications);
      console.log(
        `  Demo: ${applications.length} applications (${PIPELINE.length} pending across all four stages).`,
      );
    }

    /* Department announcements, so no department reads as "gone quiet". */
    if ((await col("announcements").countDocuments({ audience: "departments" })) === 0) {
      const author = members.find((m) => m.role === "vice_president")?._id ?? null;
      const DEPT_NEWS = {
        hr: {
          title: "Interview slots are up for the new cycle",
          body: "Ten candidates are through to interviews. Claim a slot in the applications board and add your scores the same evening, while you still remember who said what.",
        },
        pr: {
          title: "Sponsor renewals start this week",
          body: "Three of our six sponsors come up for renewal before the season ends. Pull last season's attendance numbers from analytics before you email them: they ask every time.",
        },
        "media-design": {
          title: "Shot list for the cup final",
          body: "Two photographers on the sideline, one roaming. We want the bench reactions, not just the goals. Upload to the shared drive the same night so the recap goes out while people still care.",
        },
        "coordination-events": {
          title: "Venue booking moved to Sunday",
          body: "The indoor court releases its slots on Sunday morning now, not Thursday. Whoever is on logistics that week, set an alarm. We lost two sessions last month to a slow booking.",
        },
      };

      const rows = depts
        .filter((d) => DEPT_NEWS[d.slug])
        .map((d, i) => ({
          ...DEPT_NEWS[d.slug],
          image: "",
          audience: "departments",
          departments: [d._id],
          pinned: false,
          publishAt: days(-(i + 1) * 2),
          expiresAt: null,
          author,
          createdAt: days(-(i + 1) * 2),
          updatedAt: days(-(i + 1) * 2),
        }));

      /* Plus two more club-wide, so the feed is not a single post. */
      rows.push(
        {
          title: "Streak freezes reset at the end of the month",
          body: "Everyone gets one freeze token per month. Unused tokens do not roll over, so if you know you are travelling, spend it before the 30th rather than losing the streak.",
          image: "",
          audience: "club",
          departments: [],
          pinned: false,
          publishAt: days(-5),
          expiresAt: null,
          author,
          createdAt: days(-5),
          updatedAt: days(-5),
        },
        {
          title: "Trivia night: the standings are live",
          body: "Last night's answers are published and the board is up. Check which question you got wrong before you argue about it in the group chat.",
          image: "",
          audience: "club",
          departments: [],
          pinned: false,
          publishAt: days(-9),
          expiresAt: null,
          author,
          createdAt: days(-9),
          updatedAt: days(-9),
        },
      );

      await col("announcements").insertMany(rows);
      console.log(`  Demo: ${rows.length} announcements (${rows.length - 2} per department).`);
    }

    /* The reusable question bank the quiz builder pulls from. */
    if ((await col("bankquestions").countDocuments()) === 0) {
      const bank = TRIVIA_MIXED.map((q) => ({
        type: q.type ?? "multiple_choice",
        prompt: q.prompt,
        image: "",
        options: q.options ?? [],
        correctIndex: q.correctIndex ?? 0,
        correctText: q.correctText ?? "",
        category: q.category ?? "",
        difficulty: q.difficulty ?? "medium",
        explanation: "",
        createdBy: null,
        ...stamp(),
      }));
      await col("bankquestions").insertMany(bank);
      console.log(`  Demo: ${bank.length} questions in the bank.`);
    }

    /* The XP every one of those actions earned */
    if (ledger.length && (await col("xpledgers").countDocuments()) === 0) {
      await col("xpledgers").insertMany(ledger);
      console.log(`  Demo: ${ledger.length} XP ledger entries.`);
    }
  }

  console.log("\n  Done.\n");

  if (presidentPassword) {
    console.log("  ┌──────────────────────────────────────────────┐");
    console.log("  │  President account created                   │");
    console.log("  ├──────────────────────────────────────────────┤");
    console.log(`  │  Email:    ${presidentEmail.padEnd(33)} │`);
    console.log(`  │  Password: ${presidentPassword.padEnd(33)} │`);
    console.log("  └──────────────────────────────────────────────┘");
    console.log("\n  Save that password — it is not shown again.");
    console.log("  Change it after your first login.\n");
  } else {
    console.log(`  President account already exists (${presidentEmail}).`);
    console.log("  Reset its password from the admin if you need to.\n");
  }

  if (devPassword) {
    console.log("  ┌────────────────────────────────────────────┐");
    console.log("  │  Admin Dev account created                   │");
    console.log("  ├────────────────────────────────────────────┤");
    console.log(`  │  Email:    ${devEmail.padEnd(33)} │`);
    console.log(`  │  Password: ${devPassword.padEnd(33)} │`);
    console.log("  └────────────────────────────────────────────┘");
    console.log("  Full access to everything, including every account.");
    console.log("  Save that password — it is not shown again.");
    console.log("");
  }

  if (!DEMO) {
    console.log("  Tip: run `node --env-file=.env.local scripts/seed.mjs --demo`");
    console.log("       to also fill it with a demo club: members, events, a league and trivia.\n");
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("\n  Seed failed:", err.message, "\n");
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
