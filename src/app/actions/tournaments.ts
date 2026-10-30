"use server";

import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { Match, MvpVote, Team, Tournament, User, Attendance } from "@/models";
import { assertPermission, audit, getSession } from "@/lib/auth";
import { awardXp, grantBadge } from "@/lib/gamification";
import { randomCode, shuffle, slugify } from "@/lib/utils";
import type { ActionResult } from "@/app/actions/events";

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

export interface TournamentInput {
  id?: string;
  name: string;
  sport: string;
  description?: string;
  format: string;
  teamSize: number;
  maxTeams: number;
  soloEntry?: boolean;
  startsAt?: string;
  registrationOpensAt?: string;
  registrationClosesAt?: string;
  rosterLockAt?: string;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  tiebreakers: string[];
  groupCount?: number;
  advancePerGroup?: number;
  matchDuration?: number;
  venues?: string[];
  rules?: string;
  seeding?: string;
  published?: boolean;
  status?: string;
  logo?: string;
  coverImage?: string;
}

export async function saveTournament(
  input: TournamentInput,
): Promise<ActionResult & { slug?: string }> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  if (!input.name.trim()) return { ok: false, error: "Name the tournament." };

  await connectDB();
  const doc = {
    name: input.name.trim(),
    sport: input.sport,
    description: input.description ?? "",
    format: input.format,
    teamSize: input.teamSize,
    maxTeams: input.maxTeams,
    soloEntry: input.soloEntry ?? false,
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    registrationOpensAt: input.registrationOpensAt ? new Date(input.registrationOpensAt) : null,
    registrationClosesAt: input.registrationClosesAt ? new Date(input.registrationClosesAt) : null,
    rosterLockAt: input.rosterLockAt ? new Date(input.rosterLockAt) : null,
    pointsWin: input.pointsWin,
    pointsDraw: input.pointsDraw,
    pointsLoss: input.pointsLoss,
    tiebreakers: input.tiebreakers,
    groupCount: input.groupCount ?? 2,
    advancePerGroup: input.advancePerGroup ?? 2,
    matchDuration: input.matchDuration ?? 60,
    venues: input.venues ?? [],
    rules: input.rules ?? "",
    seeding: input.seeding ?? "random",
    published: input.published ?? false,
    status: input.status ?? "setup",
    logo: input.logo ?? "",
    coverImage: input.coverImage ?? "",
  };

  if (input.id) {
    const updated = await Tournament.findByIdAndUpdate(input.id, doc, { new: true });
    if (!updated) return { ok: false, error: "Tournament not found." };
    await audit({
      actor: session,
      action: "tournament.update",
      entityId: input.id,
      summary: `Updated ${input.name}`,
    });
    revalidatePath(`/league/${updated.slug}`);
    revalidatePath("/admin/tournaments");
    return { ok: true, message: "Tournament saved.", slug: updated.slug };
  }

  let slug = slugify(input.name);
  if (await Tournament.exists({ slug })) slug = `${slug}-${randomCode(4).toLowerCase()}`;

  const created = await Tournament.create({ ...doc, slug, createdBy: session.sub });
  await audit({
    actor: session,
    action: "tournament.create",
    entityId: String(created._id),
    summary: `Created ${input.name}`,
  });

  revalidatePath("/league");
  revalidatePath("/admin/tournaments");
  return { ok: true, message: "Tournament created.", slug };
}

export async function deleteTournament(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  await connectDB();
  const doc = await Tournament.findByIdAndDelete(id);
  await Team.deleteMany({ tournament: id });
  await Match.deleteMany({ tournament: id });
  await audit({
    actor: session,
    action: "tournament.delete",
    entityId: id,
    summary: `Deleted ${doc?.name ?? id}`,
  });
  revalidatePath("/league");
  revalidatePath("/admin/tournaments");
  return { ok: true, message: "Tournament deleted." };
}

/* ── Teams ─────────────────────────────────────────────────── */

export async function saveTeam(input: {
  id?: string;
  tournamentId: string;
  name: string;
  color?: string;
  group?: string;
  seed?: number;
  captainId?: string;
  playerIds?: string[];
  approved?: boolean;
}): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  if (!input.name.trim()) return { ok: false, error: "Name the team." };

  await connectDB();
  const doc = {
    tournament: input.tournamentId,
    name: input.name.trim(),
    color: input.color ?? "#203FD7",
    group: input.group ?? "",
    seed: input.seed ?? 0,
    captain: input.captainId || null,
    players: input.playerIds ?? [],
  };

  if (input.id) {
    /* Approval is a decision of its own — see setTeamApproval. Folding it into
       the update meant that renaming a team quietly admitted it to the draw. */
    await Team.findByIdAndUpdate(input.id, {
      ...doc,
      ...(input.approved === undefined ? {} : { approved: input.approved }),
    });
  } else {
    // A team an admin types in is one they have already decided to accept.
    await Team.create({ ...doc, approved: input.approved ?? true });
  }

  await audit({
    actor: session,
    action: input.id ? "team.update" : "team.create",
    entityId: input.id,
    summary: `${input.id ? "Updated" : "Added"} team ${input.name}`,
  });

  revalidatePath("/admin/tournaments");
  return { ok: true, message: "Team saved." };
}

/**
 * Approval is what admits a team to the draw, so it needs somewhere to be
 * given. Squads an admin types in are accepted on the spot; the ones that
 * arrive by registration sit unapproved until someone says yes — which is the
 * entire point of the flag, and was previously unreachable from the admin.
 */
export async function setTeamApproval(
  ids: string[],
  approved: boolean,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  if (!ids.length) return { ok: false, error: "No teams to act on." };

  await connectDB();
  const teams = await Team.find({ _id: { $in: ids } }).select("name").lean();
  if (!teams.length) return { ok: false, error: "Team not found." };

  await Team.updateMany({ _id: { $in: ids } }, { $set: { approved } });

  const who = teams.length === 1 ? teams[0].name : `${teams.length} teams`;
  await audit({
    actor: session,
    action: approved ? "team.approve" : "team.unapprove",
    entityType: "Team",
    entityId: teams.length === 1 ? String(teams[0]._id) : undefined,
    summary: `${approved ? "Approved" : "Withdrew approval for"} ${who}`,
  });

  revalidatePath("/league");
  revalidatePath("/admin/tournaments");
  return {
    ok: true,
    message: approved ? `${who} approved.` : `${who} moved back to pending.`,
  };
}

export async function deleteTeam(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  await assertPermission("tournaments.manage");
  await connectDB();
  await Team.findByIdAndDelete(id);
  await Match.deleteMany({ $or: [{ homeTeam: id }, { awayTeam: id }] });
  revalidatePath("/admin/tournaments");
  return { ok: true, message: "Team removed." };
}

/* ── Draw generation ───────────────────────────────────────── */

/**
 * Builds the fixture list for a tournament. Knockout brackets are padded to
 * the next power of two with byes, and each match is linked to the one its
 * winner feeds into so the bracket advances on its own.
 */
export async function generateDraw(tournamentId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  await connectDB();

  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) return { ok: false, error: "Tournament not found." };

  const teams = await Team.find({ tournament: tournamentId, approved: true }).lean();
  if (teams.length < 2) return { ok: false, error: "You need at least two approved teams." };

  await Match.deleteMany({ tournament: tournamentId });

  // Seeding
  let ordered = [...teams];
  if (tournament.seeding === "random") ordered = shuffle(ordered);
  else if (tournament.seeding === "xp") {
    const xp = await User.find({ _id: { $in: ordered.flatMap((t) => t.players ?? []) } })
      .select("xpLifetime")
      .lean();
    const xpById = new Map(xp.map((u) => [String(u._id), u.xpLifetime]));
    ordered.sort((a, b) => {
      const sum = (t: typeof a) =>
        (t.players ?? []).reduce((acc, p) => acc + (xpById.get(String(p)) ?? 0), 0);
      return sum(b) - sum(a);
    });
  } else {
    ordered.sort((a, b) => (a.seed || 999) - (b.seed || 999));
  }

  let created = 0;

  if (tournament.format === "league") {
    // Round robin — circle method.
    const list = [...ordered.map((t) => String(t._id))];
    if (list.length % 2) list.push("BYE");
    const rounds = list.length - 1;
    const half = list.length / 2;
    const start = tournament.startsAt ?? new Date();

    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < half; i++) {
        const home = list[i];
        const away = list[list.length - 1 - i];
        if (home === "BYE" || away === "BYE") continue;
        await Match.create({
          tournament: tournamentId,
          round: r + 1,
          roundLabel: `Matchday ${r + 1}`,
          homeTeam: r % 2 ? away : home,
          awayTeam: r % 2 ? home : away,
          scheduledAt: new Date(start.getTime() + r * 7 * 86400000),
          venue: tournament.venues?.[0] ?? "",
          status: "scheduled",
        });
        created++;
      }
      // Rotate, keeping the first fixed.
      list.splice(1, 0, list.pop() as string);
    }
  } else {
    // Knockout — pad to a power of two with byes.
    const size = 2 ** Math.ceil(Math.log2(ordered.length));
    const slots: (string | null)[] = ordered.map((t) => String(t._id));
    while (slots.length < size) slots.push(null);

    const roundsTotal = Math.log2(size);
    let previous: string[] = [];

    for (let round = roundsTotal; round >= 1; round--) {
      const roundIndex = roundsTotal - round + 1;
      const matchCount = 2 ** (round - 1);
      const ids: string[] = [];

      for (let i = 0; i < matchCount; i++) {
        const isFirst = roundIndex === 1;
        const match = await Match.create({
          tournament: tournamentId,
          round: roundIndex,
          roundLabel:
            round === 1 ? "Final" : round === 2 ? "Semi-final" : round === 3 ? "Quarter-final" : `Round ${roundIndex}`,
          bracketSlot: i,
          homeTeam: isFirst ? slots[i * 2] : null,
          awayTeam: isFirst ? slots[i * 2 + 1] : null,
          scheduledAt: tournament.startsAt
            ? new Date(tournament.startsAt.getTime() + (roundIndex - 1) * 7 * 86400000)
            : null,
          venue: tournament.venues?.[0] ?? "",
          status: "scheduled",
        });
        ids.push(String(match._id));
        created++;
      }

      // Link the previous round's matches into this one.
      if (previous.length) {
        for (let i = 0; i < previous.length; i++) {
          await Match.findByIdAndUpdate(previous[i], {
            nextMatch: ids[Math.floor(i / 2)],
            nextSlot: i % 2,
          });
        }
      }
      previous = ids;
    }
  }

  tournament.status = "running";
  await tournament.save();

  await audit({
    actor: session,
    action: "tournament.draw",
    entityId: tournamentId,
    summary: `Generated ${created} fixtures for ${tournament.name}`,
  });

  revalidatePath(`/league/${tournament.slug}`);
  revalidatePath("/admin/tournaments");
  return { ok: true, message: `${created} fixtures created.` };
}

/* ── Match results ─────────────────────────────────────────── */

export async function saveMatchResult(input: {
  matchId: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  scheduledAt?: string;
  venue?: string;
  notes?: string;
  mvpId?: string | null;
  events?: { minute: number; type: string; playerId?: string; teamId?: string }[];
}): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  await connectDB();

  const match = await Match.findById(input.matchId).populate("homeTeam awayTeam", "name players");
  if (!match) return { ok: false, error: "Match not found." };

  match.homeScore = input.homeScore as never;
  match.awayScore = input.awayScore as never;
  match.status = input.status as typeof match.status;
  if (input.scheduledAt) match.scheduledAt = new Date(input.scheduledAt);
  if (input.venue !== undefined) match.venue = input.venue;
  if (input.notes !== undefined) match.notes = input.notes;
  match.mvp = (input.mvpId || null) as never;
  if (input.events) {
    match.events = input.events.map((e) => ({
      minute: e.minute,
      type: e.type,
      player: e.playerId || null,
      team: e.teamId || null,
      note: "",
    })) as never;
  }

  const finished = input.status === "finished" && input.homeScore != null && input.awayScore != null;
  let winnerId: string | null = null;

  if (finished) {
    if (input.homeScore! > input.awayScore!) winnerId = String(match.homeTeam?._id ?? match.homeTeam);
    else if (input.awayScore! > input.homeScore!)
      winnerId = String(match.awayTeam?._id ?? match.awayTeam);
    match.winner = (winnerId ?? null) as never;
  }

  await match.save();

  // Advance the knockout bracket.
  if (finished && winnerId && match.nextMatch) {
    const field = match.nextSlot === 0 ? "homeTeam" : "awayTeam";
    await Match.findByIdAndUpdate(match.nextMatch, { [field]: winnerId });
    const loserId =
      winnerId === String(match.homeTeam?._id ?? match.homeTeam)
        ? String(match.awayTeam?._id ?? match.awayTeam)
        : String(match.homeTeam?._id ?? match.homeTeam);
    await Team.findByIdAndUpdate(loserId, { eliminated: true });
  }

  // XP for the winning squad.
  if (finished && winnerId) {
    const team = await Team.findById(winnerId).select("players name").lean();
    for (const playerId of team?.players ?? []) {
      await awardXp({
        userId: String(playerId),
        amount: 150,
        reason: `Match win — ${team?.name}`,
        ruleKey: "match_win",
        sourceType: "match",
        sourceId: input.matchId,
        awardedBy: session.sub,
      });
    }
  }

  // MVP XP.
  if (input.mvpId) {
    await awardXp({
      userId: input.mvpId,
      amount: 20,
      reason: "Named MVP",
      ruleKey: "mvp_vote",
      sourceType: "match",
      sourceId: input.matchId,
      awardedBy: session.sub,
    });
  }

  await audit({
    actor: session,
    action: "match.result",
    entityId: input.matchId,
    summary: `${input.homeScore ?? "-"} – ${input.awayScore ?? "-"} (${input.status})`,
  });

  const tournament = await Tournament.findById(match.tournament).select("slug").lean();
  if (tournament) revalidatePath(`/league/${tournament.slug}`);
  revalidatePath("/admin/tournaments");
  return { ok: true, message: "Result saved." };
}

export async function setChampion(tournamentId: string, teamId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  await connectDB();

  const tournament = await Tournament.findByIdAndUpdate(
    tournamentId,
    { champion: teamId, status: "finished" },
    { new: true },
  );
  const team = await Team.findById(teamId).select("players name").lean();

  for (const playerId of team?.players ?? []) {
    await grantBadge(String(playerId), "event-champion", session.sub);
  }

  await audit({
    actor: session,
    action: "tournament.champion",
    entityId: tournamentId,
    summary: `${team?.name} won ${tournament?.name}`,
  });

  if (tournament) revalidatePath(`/league/${tournament.slug}`);
  return { ok: true, message: `${team?.name} crowned champion. Badges awarded.` };
}

/* ── MVP voting ────────────────────────────────────────────── */

export async function openMvpVoting(
  matchId: string,
  hours = 24,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  await assertPermission("tournaments.manage");
  await connectDB();
  await Match.findByIdAndUpdate(matchId, {
    mvpVotingOpen: true,
    mvpVotingClosesAt: new Date(Date.now() + hours * 3600000),
  });
  revalidatePath("/admin/tournaments");
  return { ok: true, message: `MVP voting open for ${hours} hours.` };
}

export async function castMvpVote(matchId: string, playerId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await getSession();
  if (!session || session.status !== "active") return { ok: false, error: "Please log in." };

  await connectDB();
  const match = await Match.findById(matchId);
  if (!match?.mvpVotingOpen) return { ok: false, error: "Voting is not open for this match." };
  if (match.mvpVotingClosesAt && match.mvpVotingClosesAt < new Date()) {
    return { ok: false, error: "Voting has closed." };
  }

  // Attendees only.
  const attended = await Attendance.exists({ user: session.sub });
  if (!attended) return { ok: false, error: "Only members who attended can vote." };

  const existing = await MvpVote.findOne({ match: matchId, voter: session.sub });
  if (existing) return { ok: false, error: "You already voted on this match." };

  await MvpVote.create({ match: matchId, voter: session.sub, player: playerId });
  return { ok: true, message: "Vote recorded." };
}

export async function closeMvpVoting(matchId: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("tournaments.manage");
  await connectDB();

  const votes = await MvpVote.aggregate([
    { $match: { match: matchId } },
    { $group: { _id: "$player", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 1 },
  ]);

  const winner = votes[0]?._id;
  await Match.findByIdAndUpdate(matchId, {
    mvpVotingOpen: false,
    ...(winner ? { mvp: winner } : {}),
  });

  if (winner) {
    await awardXp({
      userId: String(winner),
      amount: 20,
      reason: "Voted MVP by attendees",
      ruleKey: "mvp_vote",
      sourceType: "match",
      sourceId: matchId,
      awardedBy: session.sub,
    });
  }

  revalidatePath("/admin/tournaments");
  return { ok: true, message: winner ? "MVP decided." : "Voting closed with no votes." };
}

export async function getTournamentAdminData(tournamentId: string) {
  if (!hasDB()) return null;
  await assertPermission("tournaments.manage");
  await connectDB();

  const [tournament, teams, matches, members] = await Promise.all([
    Tournament.findById(tournamentId).lean(),
    Team.find({ tournament: tournamentId }).populate("captain", "name").sort({ seed: 1 }).lean(),
    Match.find({ tournament: tournamentId })
      .populate("homeTeam awayTeam", "name color players")
      .populate("mvp", "name")
      .sort({ round: 1, bracketSlot: 1 })
      .lean(),
    User.find({ status: "active" }).select("name").sort({ name: 1 }).lean(),
  ]);

  return JSON.parse(JSON.stringify({ tournament, teams, matches, members }));
}
