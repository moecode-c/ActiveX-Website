"use server";

import { revalidatePath } from "next/cache";
import { connectDB, hasDB } from "@/lib/db";
import { BankQuestion, Quiz, QuizAttempt, Season } from "@/models";
import { assertPermission, audit, getSession } from "@/lib/auth";
import { awardXp, grantBadge } from "@/lib/gamification";
import { randomCode, shuffle, slugify } from "@/lib/utils";
import type { ActionResult } from "@/app/actions/events";

/** How late an attempt may still land once its time is up. */
const SUBMIT_GRACE_SECONDS = 30;

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

export interface QuestionInput {
  type: string;
  prompt: string;
  image?: string;
  options: string[];
  correctIndex: number;
  correctText?: string;
  points: number;
  category?: string;
  difficulty?: string;
  explanation?: string;
}

export interface QuizInput {
  id?: string;
  title: string;
  description?: string;
  coverImage?: string;
  opensAt: string;
  closesAt: string;
  timeLimitSeconds: number;
  questions: QuestionInput[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  speedBonus: boolean;
  showAnswersAfterClose: boolean;
  xpParticipate: number;
  xpWin: number;
  status?: string;
}

/* ── Admin ─────────────────────────────────────────────────── */

export async function saveQuiz(input: QuizInput): Promise<ActionResult & { slug?: string }> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("trivia.manage");

  if (!input.title.trim()) return { ok: false, error: "Name the quiz." };
  if (!input.questions.length) return { ok: false, error: "Add at least one question." };
  if (new Date(input.closesAt) <= new Date(input.opensAt)) {
    return { ok: false, error: "The closing time has to be after the opening time." };
  }

  await connectDB();
  const doc = {
    title: input.title.trim(),
    description: input.description ?? "",
    coverImage: input.coverImage ?? "",
    opensAt: new Date(input.opensAt),
    closesAt: new Date(input.closesAt),
    timeLimitSeconds: input.timeLimitSeconds,
    questions: input.questions,
    shuffleQuestions: input.shuffleQuestions,
    shuffleOptions: input.shuffleOptions,
    speedBonus: input.speedBonus,
    showAnswersAfterClose: input.showAnswersAfterClose,
    xpParticipate: input.xpParticipate,
    xpWin: input.xpWin,
    status: input.status ?? "draft",
  };

  if (input.id) {
    const updated = await Quiz.findByIdAndUpdate(input.id, doc, { new: true });
    if (!updated) return { ok: false, error: "Quiz not found." };
    await audit({
      actor: session,
      action: "quiz.update",
      entityId: input.id,
      summary: `Updated "${input.title}"`,
    });
    revalidatePath("/admin/trivia");
    return { ok: true, message: "Quiz saved.", slug: updated.slug };
  }

  let slug = slugify(input.title);
  if (await Quiz.exists({ slug })) slug = `${slug}-${randomCode(4).toLowerCase()}`;

  await Quiz.create({ ...doc, slug, createdBy: session.sub });
  await audit({
    actor: session,
    action: "quiz.create",
    summary: `Created "${input.title}"`,
  });

  revalidatePath("/admin/trivia");
  revalidatePath("/dashboard");
  return { ok: true, message: "Quiz created.", slug };
}

export async function setQuizStatus(id: string, status: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("trivia.manage");
  await connectDB();
  const quiz = await Quiz.findByIdAndUpdate(id, { status }, { new: true });
  if (!quiz) return { ok: false, error: "Quiz not found." };
  await audit({
    actor: session,
    action: "quiz.status",
    entityId: id,
    summary: `"${quiz.title}" set to ${status}`,
  });
  revalidatePath("/admin/trivia");
  revalidatePath("/dashboard");
  return { ok: true, message: `Quiz ${status}.` };
}

export async function deleteQuiz(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("trivia.manage");
  await connectDB();
  const quiz = await Quiz.findByIdAndDelete(id);
  await QuizAttempt.deleteMany({ quiz: id });
  await audit({
    actor: session,
    action: "quiz.delete",
    entityId: id,
    summary: `Deleted "${quiz?.title ?? id}"`,
  });
  revalidatePath("/admin/trivia");
  return { ok: true, message: "Quiz deleted." };
}

/**
 * Scores every submitted attempt and publishes the leaderboard. Correct
 * answers are only revealed to members after this runs.
 */
export async function publishQuizResults(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("trivia.manage");
  await connectDB();

  const quiz = await Quiz.findById(id);
  if (!quiz) return { ok: false, error: "Quiz not found." };
  if (quiz.closesAt > new Date()) {
    return { ok: false, error: "Wait until the window closes before publishing results." };
  }
  if (quiz.status === "published") return { ok: false, error: "Results are already published." };

  const attempts = await QuizAttempt.find({ quiz: id, submittedAt: { $ne: null } });
  const correctById = new Map(
    quiz.questions.map((q) => [
      String(q._id),
      { correctIndex: q.correctIndex, correctText: q.correctText, points: q.points, type: q.type },
    ]),
  );

  const scored: { attempt: (typeof attempts)[number]; score: number }[] = [];

  for (const attempt of attempts) {
    const answers = (attempt.answers ?? {}) as Record<string, number | string>;
    let score = 0;
    let correctCount = 0;

    for (const [questionId, answer] of Object.entries(answers)) {
      const q = correctById.get(questionId);
      if (!q) continue;
      const right =
        q.type === "short_text"
          ? String(answer).trim().toLowerCase() === (q.correctText ?? "").trim().toLowerCase()
          : Number(answer) === q.correctIndex;
      if (right) {
        correctCount++;
        score += q.points;
      }
    }

    // Speed bonus: up to 50% extra, scaled by how much of the limit was left.
    if (quiz.speedBonus && quiz.timeLimitSeconds > 0 && attempt.timeTakenSeconds > 0) {
      const left = Math.max(0, quiz.timeLimitSeconds - attempt.timeTakenSeconds);
      score = Math.round(score * (1 + 0.5 * (left / quiz.timeLimitSeconds)));
    }

    attempt.correctCount = correctCount;
    attempt.score = score;
    attempt.scored = true;
    await attempt.save();
    scored.push({ attempt, score });
  }

  scored.sort((a, b) => b.score - a.score);

  for (const { attempt } of scored) {
    await awardXp({
      userId: String(attempt.user),
      amount: quiz.xpParticipate,
      reason: `Took part in ${quiz.title}`,
      ruleKey: "trivia_participate",
      sourceType: "quiz",
      sourceId: id,
      awardedBy: session.sub,
    });
  }

  const winner = scored[0];
  if (winner && winner.score > 0) {
    await awardXp({
      userId: String(winner.attempt.user),
      amount: quiz.xpWin,
      reason: `Won ${quiz.title}`,
      ruleKey: "trivia_win",
      sourceType: "quiz",
      sourceId: id,
      awardedBy: session.sub,
    });
    await grantBadge(String(winner.attempt.user), "trivia-master", session.sub);
  }

  quiz.status = "published";
  quiz.resultsPublishedAt = new Date();
  await quiz.save();

  await audit({
    actor: session,
    action: "quiz.publish",
    entityId: id,
    summary: `Published results for "${quiz.title}" (${scored.length} attempts)`,
  });

  revalidatePath("/admin/trivia");
  revalidatePath("/dashboard");
  revalidatePath(`/trivia/${quiz.slug}`);
  return {
    ok: true,
    message: `${scored.length} attempts scored. XP and the Trivia Master badge are awarded.`,
  };
}

/* ── Question bank ─────────────────────────────────────────── */

export async function saveBankQuestion(input: QuestionInput & { id?: string }): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("trivia.manage");
  await connectDB();

  const doc = {
    type: input.type,
    prompt: input.prompt,
    image: input.image ?? "",
    options: input.options,
    correctIndex: input.correctIndex,
    correctText: input.correctText ?? "",
    category: input.category ?? "",
    difficulty: input.difficulty ?? "medium",
    explanation: input.explanation ?? "",
  };

  if (input.id) await BankQuestion.findByIdAndUpdate(input.id, doc);
  else await BankQuestion.create({ ...doc, createdBy: session.sub });

  revalidatePath("/admin/trivia");
  return { ok: true, message: "Question saved to the bank." };
}

export async function deleteBankQuestion(id: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  await assertPermission("trivia.manage");
  await connectDB();
  await BankQuestion.findByIdAndDelete(id);
  revalidatePath("/admin/trivia");
  return { ok: true, message: "Question removed." };
}

export async function getBankQuestions() {
  if (!hasDB()) return [];
  await assertPermission("trivia.manage");
  await connectDB();
  return JSON.parse(
    JSON.stringify(await BankQuestion.find().sort({ createdAt: -1 }).limit(500).lean()),
  );
}

/* ── Member taking a quiz ──────────────────────────────────── */

/** Starts (or resumes) an attempt and returns the questions without answers. */
export async function startAttempt(quizSlug: string) {
  if (!hasDB()) return { ok: false as const, error: "Database not connected." };
  const session = await getSession();
  if (!session || session.status !== "active") {
    return { ok: false as const, error: "Please log in." };
  }

  await connectDB();
  const quiz = await Quiz.findOne({ slug: quizSlug });
  // A draft is still being written: its questions aren't for members yet,
  // whatever its dates say.
  if (!quiz || quiz.status === "draft") return { ok: false as const, error: "Quiz not found." };

  const now = new Date();
  if (now < quiz.opensAt) return { ok: false as const, error: "This quiz hasn't opened yet." };
  if (now > quiz.closesAt) return { ok: false as const, error: "This quiz has closed." };

  let attempt = await QuizAttempt.findOne({ quiz: quiz._id, user: session.sub });
  if (attempt?.submittedAt) {
    return { ok: false as const, error: "You've already submitted this quiz." };
  }

  // Per-user ordering, stable across a resume.
  const seed = Number(String(session.sub).slice(-6).replace(/\D/g, "") || 1);
  let questions = quiz.questions.map((q) => ({
    _id: String(q._id),
    type: q.type,
    prompt: q.prompt,
    image: q.image,
    options: q.options,
    points: q.points,
  }));
  if (quiz.shuffleQuestions) questions = shuffle(questions, seed);

  if (!attempt) {
    attempt = await QuizAttempt.create({
      quiz: quiz._id,
      user: session.sub,
      startedAt: now,
      questionOrder: questions.map((q) => q._id),
    });
  }

  const elapsed = Math.floor((now.getTime() - attempt.startedAt.getTime()) / 1000);
  const secondsLeft = Math.max(0, quiz.timeLimitSeconds - elapsed);

  return {
    ok: true as const,
    quiz: {
      _id: String(quiz._id),
      title: quiz.title,
      description: quiz.description,
      timeLimitSeconds: quiz.timeLimitSeconds,
      closesAt: quiz.closesAt.toISOString(),
    },
    questions,
    secondsLeft,
  };
}

export async function submitAttempt(
  quizSlug: string,
  answers: Record<string, number | string>,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await getSession();
  if (!session) return { ok: false, error: "Please log in." };

  await connectDB();
  const quiz = await Quiz.findOne({ slug: quizSlug }).select(
    "_id closesAt timeLimitSeconds title",
  );
  if (!quiz) return { ok: false, error: "Quiz not found." };

  const attempt = await QuizAttempt.findOne({ quiz: quiz._id, user: session.sub });
  if (!attempt) return { ok: false, error: "Start the quiz first." };
  if (attempt.submittedAt) return { ok: false, error: "You've already submitted." };

  const now = new Date();
  const elapsed = Math.floor((now.getTime() - attempt.startedAt.getTime()) / 1000);

  // The timer lives in the browser, so the server holds the line: answers
  // after the time limit or the window would otherwise count in full. The
  // grace covers the auto-submit's trip over a slow connection.
  const late =
    elapsed > quiz.timeLimitSeconds + SUBMIT_GRACE_SECONDS ||
    now.getTime() > quiz.closesAt.getTime() + SUBMIT_GRACE_SECONDS * 1000;
  if (late) return { ok: false, error: "Time's up — this attempt can no longer be submitted." };

  attempt.answers = answers;
  attempt.submittedAt = now;
  attempt.timeTakenSeconds = Math.min(elapsed, quiz.timeLimitSeconds);
  await attempt.save();

  revalidatePath("/dashboard");
  return {
    ok: true,
    message: "Submitted. Results are published once the window closes.",
  };
}

export async function getQuizResults(quizSlug: string) {
  if (!hasDB()) return null;
  await connectDB();

  const quiz = await Quiz.findOne({ slug: quizSlug }).lean();
  if (!quiz || quiz.status !== "published") return null;

  const attempts = await QuizAttempt.find({ quiz: quiz._id, scored: true })
    .populate("user", "name username avatar")
    .sort({ score: -1, timeTakenSeconds: 1 })
    .limit(100)
    .lean();

  const session = await getSession();
  const mine = session ? attempts.find((a) => String(a.user?._id) === session.sub) : null;

  return JSON.parse(
    JSON.stringify({
      quiz: {
        title: quiz.title,
        slug: quiz.slug,
        questions: quiz.showAnswersAfterClose ? quiz.questions : [],
        resultsPublishedAt: quiz.resultsPublishedAt,
      },
      leaderboard: attempts.map((a, i) => ({
        rank: i + 1,
        name: (a.user as unknown as { name?: string })?.name ?? "Member",
        avatar: (a.user as unknown as { avatar?: string })?.avatar ?? "",
        score: a.score,
        correctCount: a.correctCount,
        timeTakenSeconds: a.timeTakenSeconds,
      })),
      mine: mine
        ? {
            score: mine.score,
            correctCount: mine.correctCount,
            answers: mine.answers,
            rank: attempts.findIndex((a) => String(a._id) === String(mine._id)) + 1,
          }
        : null,
    }),
  );
}

/** Cumulative Trivia Cup standings for the active season. */
export async function getTriviaCup() {
  if (!hasDB()) return [];
  await connectDB();

  const season = await Season.findOne({ active: true }).select("_id startsAt").lean();
  const quizFilter: Record<string, unknown> = { status: "published" };
  if (season?.startsAt) quizFilter.opensAt = { $gte: season.startsAt };

  const quizzes = await Quiz.find(quizFilter).select("_id").lean();
  const rows = await QuizAttempt.aggregate([
    { $match: { quiz: { $in: quizzes.map((q) => q._id) }, scored: true } },
    { $group: { _id: "$user", total: { $sum: "$score" }, nights: { $sum: 1 } } },
    { $sort: { total: -1 } },
    { $limit: 50 },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
  ]);

  return JSON.parse(
    JSON.stringify(
      rows.map((r, i) => ({
        rank: i + 1,
        name: r.user.name,
        avatar: r.user.avatar,
        total: r.total,
        nights: r.nights,
      })),
    ),
  );
}
