import { describe, expect, it } from "vitest";
import { startAttempt, submitAttempt } from "@/app/actions/trivia";
import { Quiz, QuizAttempt } from "@/models";
import { makeUser, signInAs } from "./helpers";

async function makeQuiz(over: Record<string, unknown> = {}) {
  return Quiz.create({
    title: "Football Trivia",
    slug: `quiz-${Math.random().toString(36).slice(2, 8)}`,
    opensAt: new Date(Date.now() - 3600000),
    closesAt: new Date(Date.now() + 3600000),
    timeLimitSeconds: 300,
    status: "open",
    questions: [{ type: "multiple_choice", prompt: "2 + 2?", options: ["3", "4"], correctIndex: 1, points: 10 }],
    ...over,
  });
}

describe("startAttempt", () => {
  it("won't open a draft, even inside its window", async () => {
    await signInAs(await makeUser());
    const quiz = await makeQuiz({ status: "draft" });
    expect(await startAttempt(quiz.slug)).toMatchObject({ ok: false, error: "Quiz not found." });
    expect(await QuizAttempt.countDocuments({ quiz: quiz._id })).toBe(0);
  });

  it("opens a live quiz and hands out the questions", async () => {
    await signInAs(await makeUser());
    const quiz = await makeQuiz();
    const res = await startAttempt(quiz.slug);
    expect(res).toMatchObject({ ok: true });
    expect(res.ok && res.questions).toHaveLength(1);
  });
});

describe("submitAttempt", () => {
  it("takes answers inside the time limit", async () => {
    const user = await makeUser();
    await signInAs(user);
    const quiz = await makeQuiz();
    await startAttempt(quiz.slug);
    expect(await submitAttempt(quiz.slug, { x: 1 })).toMatchObject({ ok: true });
  });

  it("refuses answers once the time limit has run out", async () => {
    const user = await makeUser();
    await signInAs(user);
    const quiz = await makeQuiz({ timeLimitSeconds: 60 });
    await startAttempt(quiz.slug);
    // Started an hour ago, with a one-minute limit.
    await QuizAttempt.updateOne(
      { quiz: quiz._id, user: user._id },
      { startedAt: new Date(Date.now() - 3600000) },
    );
    expect(await submitAttempt(quiz.slug, { x: 1 })).toMatchObject({
      ok: false,
      error: expect.stringMatching(/time's up/i),
    });
    const attempt = await QuizAttempt.findOne({ quiz: quiz._id, user: user._id }).lean();
    expect(attempt?.submittedAt).toBeNull();
  });

  it("refuses answers after the quiz window has closed", async () => {
    const user = await makeUser();
    await signInAs(user);
    const quiz = await makeQuiz();
    await startAttempt(quiz.slug);
    await Quiz.updateOne({ _id: quiz._id }, { closesAt: new Date(Date.now() - 600000) });
    await QuizAttempt.updateOne(
      { quiz: quiz._id, user: user._id },
      { startedAt: new Date(Date.now() - 10000) },
    );
    expect(await submitAttempt(quiz.slug, { x: 1 })).toMatchObject({ ok: false });
  });
});
