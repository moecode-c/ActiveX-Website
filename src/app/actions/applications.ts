"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, hasDB } from "@/lib/db";
import { Application, Department, Settings, User } from "@/models";
import { assertPermission, audit, hashPassword, getSession } from "@/lib/auth";
import { grantBadge } from "@/lib/gamification";
import { randomCode, slugify } from "@/lib/utils";
import { CLUB } from "@/lib/constants";
import type { ActionResult } from "@/app/actions/events";

function noDb(): ActionResult {
  return {
    ok: false,
    error: "The database is not connected yet. Add MONGODB_URI to .env.local to enable this.",
  };
}

/* ── Public submission ─────────────────────────────────────── */

const sportBackgroundSchema = z.object({
  hasPracticed: z.boolean(),
  sports: z.array(z.string()).default([]),
  yearsExperience: z.coerce.number().min(0).max(40).default(0),
  level: z.string().default(""),
  stillPracticing: z.boolean().default(false),
  achievements: z.string().max(1000).default(""),
  interestedIn: z.array(z.string()).default([]),
});

export const applicationSchema = z.object({
  name: z.string().min(3, "Enter your full name.").max(120),
  email: z
    .string()
    .email("Enter a valid email.")
    .refine((e) => e.toLowerCase().endsWith(`@${CLUB.emailDomain}`), {
      message: `Use your university email (@${CLUB.emailDomain}).`,
    }),
  studentId: z.string().min(3, "Enter your student ID.").max(30),
  phone: z.string().min(8, "Enter a reachable phone number.").max(25),
  faculty: z.string().default(""),
  major: z.string().default(""),
  academicYear: z.string().default(""),
  dateOfBirth: z.string().default(""),
  gender: z.string().default(""),
  password: z.string().min(8, "Use at least 8 characters."),

  choice1: z.string().min(1, "Pick a first choice."),
  choice2: z.string().default(""),
  choice3: z.string().default(""),
  openToOther: z.boolean().default(true),

  sportBackground: sportBackgroundSchema,

  previousExperience: z.string().max(2000).default(""),
  skills: z.array(z.string()).default([]),
  portfolioUrl: z.string().max(400).default(""),
  cvUrl: z.string().max(400).default(""),

  hoursPerWeek: z.coerce.number().min(0).max(60).default(0),
  availability: z.array(z.string()).default([]),
  whyActiveX: z.string().min(20, "Tell us a little more — at least 20 characters.").max(2000),
  whyDepartment: z.string().max(2000).default(""),
  heardFrom: z.string().default(""),
  agreedToConduct: z.literal(true, {
    errorMap: () => ({ message: "You need to accept the code of conduct." }),
  }),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;

export async function submitApplication(
  input: ApplicationInput,
): Promise<ActionResult & { reference?: string }> {
  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  if (!hasDB()) return noDb();

  const data = parsed.data;
  await connectDB();

  const settings = await Settings.findOne({ key: "global" }).select("applicationsOpen currentCycle").lean();
  if (settings && settings.applicationsOpen === false) {
    return { ok: false, error: "Applications are closed right now. Watch our socials for the next cycle." };
  }

  const email = data.email.toLowerCase();

  const duplicate = await Application.findOne({
    $or: [{ email }, { studentId: data.studentId }],
    decision: { $in: ["pending", "accepted"] },
  }).lean();
  if (duplicate) {
    return {
      ok: false,
      error: "We already have an application with that email or student ID.",
    };
  }

  if (await User.exists({ email, status: "active" })) {
    return { ok: false, error: "That email already has an active ActiveX account. Try logging in." };
  }

  // Create the inactive shell account that activates on acceptance.
  let username = slugify(data.name).replace(/-/g, ".");
  if (await User.exists({ username })) username = `${username}.${randomCode(3).toLowerCase()}`;

  const existingShell = await User.findOne({ email, status: "applicant" });
  const passwordHash = await hashPassword(data.password);

  const user = existingShell
    ? await User.findByIdAndUpdate(
        existingShell._id,
        {
          name: data.name,
          passwordHash,
          studentId: data.studentId,
          phone: data.phone,
          faculty: data.faculty,
          major: data.major,
          academicYear: data.academicYear,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
          gender: data.gender,
          sportBackground: data.sportBackground,
          skills: data.skills,
          interests: [...data.sportBackground.sports, ...data.sportBackground.interestedIn],
        },
        { new: true },
      )
    : await User.create({
        name: data.name,
        username,
        email,
        passwordHash,
        role: "member",
        status: "applicant",
        department: null,
        studentId: data.studentId,
        phone: data.phone,
        faculty: data.faculty,
        major: data.major,
        academicYear: data.academicYear,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        gender: data.gender,
        sportBackground: data.sportBackground,
        skills: data.skills,
        interests: [...data.sportBackground.sports, ...data.sportBackground.interestedIn],
        qrCode: `AX-${randomCode(8)}`,
      });

  const reference = `AX-${randomCode(6)}`;

  await Application.create({
    reference,
    cycle: settings?.currentCycle ?? "",
    user: user?._id ?? null,
    name: data.name,
    email,
    studentId: data.studentId,
    phone: data.phone,
    faculty: data.faculty,
    major: data.major,
    academicYear: data.academicYear,
    dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
    gender: data.gender,
    choice1: data.choice1 || null,
    choice2: data.choice2 || null,
    choice3: data.choice3 || null,
    openToOther: data.openToOther,
    sportBackground: data.sportBackground,
    previousExperience: data.previousExperience,
    skills: data.skills,
    portfolioUrl: data.portfolioUrl,
    cvUrl: data.cvUrl,
    hoursPerWeek: data.hoursPerWeek,
    availability: data.availability,
    whyActiveX: data.whyActiveX,
    whyDepartment: data.whyDepartment,
    heardFrom: data.heardFrom,
    agreedToConduct: data.agreedToConduct,
    stage: "new",
    decision: "pending",
  });

  revalidatePath("/admin/applications");
  return { ok: true, reference, message: "Application received." };
}

/* ── Admin review ──────────────────────────────────────────── */

export async function updateApplicationReview(
  id: string,
  patch: {
    stage?: string;
    reviewer?: string | null;
    interviewAt?: string | null;
    interviewers?: string[];
    interviewNotes?: string;
    scoreCommunication?: number;
    scoreCommitment?: number;
    scoreSkills?: number;
    scoreCultureFit?: number;
    assignedDepartment?: string | null;
    tags?: string[];
  },
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("applications.decide");
  await connectDB();

  const update: Record<string, unknown> = { ...patch };
  if (patch.interviewAt !== undefined) {
    update.interviewAt = patch.interviewAt ? new Date(patch.interviewAt) : null;
  }
  if (patch.reviewer === "") update.reviewer = null;
  if (patch.assignedDepartment === "") update.assignedDepartment = null;

  const app = await Application.findByIdAndUpdate(id, update, { new: true });
  if (!app) return { ok: false, error: "Application not found." };

  await audit({
    actor: session,
    action: "application.review",
    entityType: "Application",
    entityId: id,
    summary: `Updated review for ${app.name}`,
  });

  revalidatePath("/admin/applications");
  return { ok: true, message: "Saved." };
}

export async function addApplicationComment(id: string, body: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("applications.view");
  if (!body.trim()) return { ok: false, error: "Write something first." };

  await connectDB();
  await Application.findByIdAndUpdate(id, {
    $push: { comments: { author: session.sub, body: body.trim() } },
  });

  revalidatePath("/admin/applications");
  return { ok: true, message: "Comment added." };
}

export async function decideApplication(
  id: string,
  decision: "accepted" | "rejected" | "pending",
  reason = "",
  departmentId?: string,
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("applications.decide");

  if (decision === "rejected" && !reason.trim()) {
    return { ok: false, error: "Add a reason — it keeps your own records straight." };
  }

  await connectDB();
  const app = await Application.findById(id);
  if (!app) return { ok: false, error: "Application not found." };

  const previous = app.decision;

  app.decision = decision;
  app.decisionReason = reason;
  app.decidedBy = session.sub as never;
  app.decidedAt = (decision === "pending" ? null : new Date()) as never;
  if (departmentId) app.assignedDepartment = departmentId as never;
  await app.save();

  if (decision === "accepted" && app.user) {
    const dept = departmentId ?? app.assignedDepartment ?? app.choice1;
    if (!dept) {
      return { ok: false, error: "Pick a department before accepting." };
    }
    await User.findByIdAndUpdate(app.user, {
      status: "active",
      role: "member",
      department: dept,
      joinedAt: new Date(),
    });
    await grantBadge(String(app.user), "new-recruit", session.sub);

    const activeCount = await User.countDocuments({ status: "active" });
    if (activeCount <= 100) await grantBadge(String(app.user), "founding-member", session.sub);
  }

  if (decision !== "accepted" && previous === "accepted" && app.user) {
    // Reversing an acceptance puts the account back to applicant.
    await User.findByIdAndUpdate(app.user, { status: "applicant", department: null });
  }

  await audit({
    actor: session,
    action: `application.${decision}`,
    entityType: "Application",
    entityId: id,
    summary: `${decision} — ${app.name}`,
    before: { decision: previous },
    after: { decision },
  });

  revalidatePath("/admin/applications");
  revalidatePath("/admin");
  return {
    ok: true,
    message:
      decision === "accepted"
        ? `${app.name} is in. Their account is active — they log in with the password they chose.`
        : decision === "rejected"
          ? "Marked as rejected."
          : "Moved back to pending.",
  };
}

export async function bulkDecide(
  ids: string[],
  decision: "accepted" | "rejected" | "pending",
  reason = "",
): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  await assertPermission("applications.decide");
  let done = 0;
  for (const id of ids) {
    const res = await decideApplication(id, decision, reason);
    if (res.ok) done++;
  }
  return { ok: true, message: `${done} of ${ids.length} applications updated.` };
}

/* ── Cycle control ─────────────────────────────────────────── */

export async function setApplicationsOpen(open: boolean, cycle?: string): Promise<ActionResult> {
  if (!hasDB()) return noDb();
  const session = await assertPermission("settings.manage");
  await connectDB();
  await Settings.findOneAndUpdate(
    { key: "global" },
    { applicationsOpen: open, ...(cycle ? { currentCycle: cycle } : {}) },
    { upsert: true },
  );
  await audit({
    actor: session,
    action: "settings.applications",
    summary: `Applications ${open ? "opened" : "closed"}${cycle ? ` for ${cycle}` : ""}`,
  });
  revalidatePath("/join");
  revalidatePath("/admin/applications");
  return { ok: true, message: `Applications ${open ? "opened" : "closed"}.` };
}

/* ── Export ────────────────────────────────────────────────── */

export async function exportApplicationsCsv(): Promise<string> {
  await assertPermission("applications.view");
  if (!hasDB()) return "";
  await connectDB();

  const [apps, depts] = await Promise.all([
    Application.find().sort({ createdAt: -1 }).lean(),
    Department.find().select("name").lean(),
  ]);
  const deptName = new Map(depts.map((d) => [String(d._id), d.name]));

  const headers = [
    "Reference",
    "Name",
    "Email",
    "Student ID",
    "Phone",
    "Faculty",
    "Year",
    "1st choice",
    "Assigned",
    "Practised sport",
    "Sports",
    "Level",
    "Years",
    "Hours/week",
    "Stage",
    "Decision",
    "Rating",
    "Submitted",
  ];

  const escape = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const rows = apps.map((a) => {
    const scores = [a.scoreCommunication, a.scoreCommitment, a.scoreSkills, a.scoreCultureFit].filter(
      (n) => n > 0,
    );
    const rating = scores.length
      ? (scores.reduce((x, y) => x + y, 0) / scores.length).toFixed(1)
      : "";
    return [
      a.reference,
      a.name,
      a.email,
      a.studentId,
      a.phone,
      a.faculty,
      a.academicYear,
      deptName.get(String(a.choice1)) ?? "",
      deptName.get(String(a.assignedDepartment)) ?? "",
      a.sportBackground?.hasPracticed ? "Yes" : "No",
      (a.sportBackground?.sports ?? []).join("; "),
      a.sportBackground?.level ?? "",
      a.sportBackground?.yearsExperience ?? 0,
      a.hoursPerWeek,
      a.stage,
      a.decision,
      rating,
      new Date(a.createdAt as unknown as string).toISOString().slice(0, 10),
    ]
      .map(escape)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}

/* ── Session helper for the public form ────────────────────── */

export async function isSignedIn() {
  const session = await getSession();
  return Boolean(session);
}
