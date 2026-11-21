import { describe, expect, it } from "vitest";
import {
  awardXp,
  evaluateBadges,
  getLevels,
  startNewSeason,
  touchStreak,
} from "@/lib/gamification";
import { Attendance, Badge, ClubEvent, Season, Settings, User, UserBadge, XpLedger } from "@/models";
import { weekStart } from "@/lib/utils";
import { makeUser } from "./helpers";

async function attendWeeksAgo(userId: unknown, weeksAgo: number[]) {
  for (const w of weeksAgo) {
    const at = weekStart(new Date());
    at.setDate(at.getDate() - 7 * w + 1); // a Sunday inside that week
    at.setHours(18);
    const e = await ClubEvent.create({
      title: `Session ${w}`,
      slug: `session-${w}-${Math.random().toString(36).slice(2, 7)}`,
      startsAt: at,
    });
    await Attendance.create({ event: e._id, user: userId, checkedInAt: at });
  }
}

describe("awardXp", () => {
  it("returns null for an unknown user", async () => {
    expect(await awardXp({ userId: "000000000000000000000000", amount: 10, reason: "x" })).toBeNull();
  });

  it("writes a ledger row and rolls the totals forward", async () => {
    const u = await makeUser();
    const r = await awardXp({ userId: String(u._id), amount: 120, reason: "Helped out" });
    expect(r).toMatchObject({ xpLifetime: 120, xpSeason: 120, leveledUp: false });
    expect(await XpLedger.countDocuments({ user: u._id, amount: 120 })).toBe(1);
  });

  it("reports a level up when a threshold is crossed", async () => {
    const u = await makeUser();
    await awardXp({ userId: String(u._id), amount: 450, reason: "a" });
    const r = await awardXp({ userId: String(u._id), amount: 100, reason: "b" });
    expect(r).toMatchObject({ leveledUp: true, from: { key: "rookie" }, to: { key: "starter" } });
    expect((await User.findById(u._id).lean())?.levelKey).toBe("starter");
  });

  it("never takes totals below zero", async () => {
    const u = await makeUser();
    const r = await awardXp({ userId: String(u._id), amount: -500, reason: "correction" });
    expect(r).toMatchObject({ xpLifetime: 0, xpSeason: 0 });
  });

  it("uses level thresholds from settings when the board has customised them", async () => {
    await Settings.create({
      key: "global",
      levels: [
        { key: "one", name: "One", minXp: 0, color: "#000" },
        { key: "two", name: "Two", minXp: 10, color: "#000" },
      ],
    });
    expect((await getLevels()).map((l) => l.key)).toEqual(["one", "two"]);
    const u = await makeUser();
    const r = await awardXp({ userId: String(u._id), amount: 10, reason: "x" });
    expect(r?.to.key).toBe("two");
  });
});

describe("touchStreak", () => {
  it("counts consecutive weeks, ignoring an empty current week", async () => {
    const u = await makeUser();
    await attendWeeksAgo(u._id, [1, 2, 3]);
    const r = await touchStreak(String(u._id));
    expect(r?.streakWeeks).toBe(3);
  });

  it("breaks on a gap", async () => {
    const u = await makeUser();
    await attendWeeksAgo(u._id, [0, 1, 3, 4, 5]);
    expect((await touchStreak(String(u._id)))?.streakWeeks).toBe(2);
  });

  it("spends a freeze token to bridge a gap", async () => {
    const u = await makeUser();
    await User.updateOne({ _id: u._id }, { freezeTokens: 1 });
    await attendWeeksAgo(u._id, [0, 1, 3, 4]);
    expect((await touchStreak(String(u._id)))?.streakWeeks).toBe(4);
  });

  it("remembers the longest streak", async () => {
    const u = await makeUser();
    await User.updateOne({ _id: u._id }, { longestStreak: 9 });
    await attendWeeksAgo(u._id, [1]);
    expect(await touchStreak(String(u._id))).toMatchObject({ streakWeeks: 1, longestStreak: 9 });
  });
});

describe("evaluateBadges", () => {
  it("awards a badge once its condition is met, and only once", async () => {
    const u = await makeUser();
    await Badge.create({
      slug: "regular",
      name: "Regular",
      rarity: "common",
      condition: { metric: "attendance_count", gte: 2 },
    });
    await User.updateOne({ _id: u._id }, { attendanceCount: 1 });
    expect(await evaluateBadges(String(u._id))).toEqual([]);

    await User.updateOne({ _id: u._id }, { attendanceCount: 2 });
    expect(await evaluateBadges(String(u._id))).toEqual(["Regular"]);
    expect(await evaluateBadges(String(u._id))).toEqual([]);
    expect(await UserBadge.countDocuments({ user: u._id })).toBe(1);
  });
});

describe("startNewSeason", () => {
  it("archives the old leaderboard and resets seasonal XP only", async () => {
    await Season.create({ name: "S1", slug: "s1", startsAt: new Date(), active: true });
    const a = await makeUser({ name: "Alpha" });
    const b = await makeUser({ name: "Bravo" });
    await User.updateOne({ _id: a._id }, { xpSeason: 300, xpLifetime: 900 });
    await User.updateOne({ _id: b._id }, { xpSeason: 500, xpLifetime: 500 });

    await startNewSeason("S2", "s2");

    const old = await Season.findOne({ slug: "s1" }).lean();
    expect(old?.active).toBe(false);
    const board = old?.archivedLeaderboard as unknown as { name: string; rank: number }[];
    expect(board.map((r) => r.name)).toEqual(["Bravo", "Alpha"]);

    expect((await Season.findOne({ active: true }).lean())?.slug).toBe("s2");
    const fresh = await User.findById(a._id).lean();
    expect(fresh).toMatchObject({ xpSeason: 0, xpLifetime: 900 });
  });
});
