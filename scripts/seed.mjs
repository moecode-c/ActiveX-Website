/**
 * Seeds a fresh ActiveX database.
 *
 *   npm run seed
 *
 * Creates the six departments, the fixed badge set, default settings, an
 * opening season, and a President account you can log in with. Pass --demo to
 * also generate sample members, events, a league and a trivia night so the
 * dashboards have something in them.
 *
 * Safe to re-run: existing records are left alone.
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const { MONGODB_URI } = process.env;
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
  { slug: "coordination", name: "Coordination", color: "#4C9F70", icon: "Network", description: "The glue. Scheduling, logistics, and making plans real." },
  { slug: "event-planning", name: "Event Planning", color: "#203FD7", icon: "CalendarDays", description: "Designing the sessions, tournaments and socials." },
  { slug: "ushering", name: "Ushering", color: "#FF4D6D", icon: "Flag", description: "On-the-ground crowd flow, check-in, and game-day operations." },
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

const code = (n = 6) => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: n }, () => a[Math.floor(Math.random() * a.length)]).join("");
};
const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
const days = (n) => new Date(Date.now() + n * 86400000);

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
  const deptBySlug = Object.fromEntries(depts.map((d) => [d.slug, d._id]));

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
        startsAt: new Date(),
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

  /* President account */
  const presidentEmail = "president@miuegypt.edu.eg";
  let presidentPassword = null;
  const existing = await col("users").findOne({ email: presidentEmail });

  if (!existing) {
    presidentPassword = `AX-${code(8)}`;
    await col("users").insertOne({
      name: "Club President",
      username: "president",
      email: presidentEmail,
      passwordHash: await bcrypt.hash(presidentPassword, 10),
      role: "president",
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
      mustChangePassword: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /* Demo content */
  if (DEMO) {
    const eventCount = await col("clubevents").countDocuments();
    if (eventCount === 0) {
      const types = ["training", "match", "workshop", "volunteering", "social"];
      const venues = ["MIU Main Field", "MIU Indoor Court", "Lecture Hall B2", "Student Hub"];
      const events = Array.from({ length: 10 }, (_, i) => {
        const title = `${["Football Training", "Basketball Night", "Nutrition Workshop", "Campus Clean-Up", "Season Social"][i % 5]} ${i + 1}`;
        const startsAt = days(i < 5 ? i + 2 : -(i - 3));
        startsAt.setHours(18, 0, 0, 0);
        return {
          title,
          slug: `${slugify(title)}-${code(4).toLowerCase()}`,
          description: "Auto-generated sample event. Edit or delete it from the admin.",
          type: types[i % types.length],
          status: "published",
          startsAt,
          endsAt: new Date(startsAt.getTime() + 2 * 3600000),
          venue: venues[i % venues.length],
          mapUrl: "",
          capacity: 30 + i * 2,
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
        };
      });
      await col("clubevents").insertMany(events);
      console.log(`  Demo: ${events.length} events created.`);
    }

    const memberCount = await col("users").countDocuments({ role: "member" });
    if (memberCount === 0) {
      const names = [
        "Youssef Hassan", "Nour El-Sayed", "Omar Khaled", "Mariam Fathy",
        "Karim Adel", "Salma Ibrahim", "Ahmed Tarek", "Farida Mostafa",
        "Ziad Nabil", "Laila Samir", "Hana Sherif", "Mohamed Essam",
      ];
      const hash = await bcrypt.hash("activex2026", 10);
      const docs = names.map((name, i) => ({
        name,
        username: slugify(name).replace(/-/g, "."),
        email: `${slugify(name).replace(/-/g, ".")}@miuegypt.edu.eg`,
        passwordHash: hash,
        role: i === 0 ? "vice_president" : i < 7 ? (i % 3 === 0 ? "head" : "co_head") : "member",
        department: i === 0 ? null : depts[i % depts.length]._id,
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
        xpLifetime: 9000 - i * 620,
        xpSeason: 3200 - i * 210,
        levelKey: "regular",
        streakWeeks: Math.max(0, 9 - i),
        longestStreak: 11 - i,
        freezeTokens: 1,
        lastQualifyingWeek: "",
        volunteerHours: 20 - i,
        attendanceCount: 50 - i * 3,
        qrCode: `AX-${code(8)}`,
        internalNotes: "",
        referredBy: null,
        joinedAt: days(-200 + i * 7),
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

  if (!DEMO) {
    console.log("  Tip: run `node --env-file=.env.local scripts/seed.mjs --demo`");
    console.log("       to also create sample members, events and announcements.\n");
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("\n  Seed failed:", err.message, "\n");
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
