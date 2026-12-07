"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  PartyPopper,
  Send,
} from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Label,
  PillSelect,
  Select,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/ui/overlays";
import { submitApplication } from "@/app/actions/applications";
import type { ApplicationInput } from "@/lib/application-schema";
import {
  ACADEMIC_YEARS,
  FACULTIES,
  HEARD_FROM,
  SKILLS,
  SPORTS,
  SPORT_LEVELS,
  CLUB,
  DELEGATE,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { DepartmentVM } from "@/lib/types";

const STEPS = [
  { key: "personal", label: "Personal" },
  { key: "department", label: "Department" },
  { key: "sport", label: "Sport" },
  { key: "experience", label: "Experience" },
  { key: "commitment", label: "Commitment" },
] as const;

const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const SLOTS = ["Morning", "Afternoon", "Evening"];

const DRAFT_KEY = "ax-application-draft";

type Draft = Omit<ApplicationInput, "agreedToConduct"> & { agreedToConduct: boolean };

const EMPTY: Draft = {
  name: "",
  email: "",
  studentId: "",
  phone: "",
  faculty: "",
  major: "",
  academicYear: "",
  dateOfBirth: "",
  gender: "",
  password: "",
  choice1: "",
  choice2: "",
  choice3: "",
  openToOther: true,
  openToDelegate: true,
  sportBackground: {
    hasPracticed: false,
    sports: [],
    yearsExperience: 0,
    level: "",
    stillPracticing: false,
    achievements: "",
    interestedIn: [],
  },
  previousExperience: "",
  skills: [],
  portfolioUrl: "",
  cvUrl: "",
  hoursPerWeek: 0,
  availability: [],
  whyActiveX: "",
  whyDepartment: "",
  heardFrom: "",
  agreedToConduct: false,
};

/** What goes in localStorage: everything but the password. */
function draftJson(draft: Draft) {
  const { password, ...rest } = draft;
  void password;
  return JSON.stringify(rest);
}

const EMPTY_DRAFT_JSON = draftJson(EMPTY);

export function ApplicationForm({
  departments,
  open,
}: {
  departments: DepartmentVM[];
  open: boolean;
}) {
  const { toast } = useToast();
  const [step, setStep] = React.useState(0);
  const [data, setData] = React.useState<Draft>(EMPTY);
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [reference, setReference] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [restored, setRestored] = React.useState(false);

  /* Draft persistence — nobody loses five steps of answers. An untouched form
     is never saved, so a second visit doesn't "restore" a blank draft over
     whatever the visitor has started typing. */
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Draft>;
        if (draftJson({ ...EMPTY, ...parsed }) === EMPTY_DRAFT_JSON) {
          localStorage.removeItem(DRAFT_KEY);
        } else {
          setData((d) => ({ ...d, ...parsed, password: "" }));
          setRestored(true);
        }
      }
    } catch {
      /* private mode */
    }
  }, []);

  React.useEffect(() => {
    try {
      const json = draftJson(data);
      if (json === EMPTY_DRAFT_JSON) localStorage.removeItem(DRAFT_KEY);
      else localStorage.setItem(DRAFT_KEY, json);
    } catch {
      /* private mode */
    }
  }, [data]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  const setSport = <K extends keyof Draft["sportBackground"]>(
    key: K,
    value: Draft["sportBackground"][K],
  ) => setData((d) => ({ ...d, sportBackground: { ...d.sportBackground, [key]: value } }));

  /* ── Per-step validation ─────────────────────────────────── */

  function validate(index: number): string | null {
    const d = data;
    if (index === 0) {
      if (d.name.trim().length < 3) return "Enter your full name.";
      if (!d.email.toLowerCase().endsWith(`@${CLUB.emailDomain}`))
        return `Use your university email (@${CLUB.emailDomain}).`;
      if (d.studentId.trim().length < 3) return "Enter your student ID.";
      if (d.phone.trim().length < 8) return "Enter a reachable phone number.";
      if (d.password.length < 8) return "Your password needs at least 8 characters.";
      if (d.password !== confirmPassword) return "The two passwords don't match.";
    }
    if (index === 1 && !d.choice1) return "Pick a first-choice department.";
    if (index === 2) {
      if (d.sportBackground.hasPracticed && !d.sportBackground.sports.length)
        return "Pick at least one sport you've practised.";
      if (d.sportBackground.hasPracticed && !d.sportBackground.level)
        return "Pick the level you played at.";
    }
    if (index === 4) {
      if (d.whyActiveX.trim().length < 20) return "Tell us a bit more about why you want to join.";
      if (!d.agreedToConduct) return "You need to accept the code of conduct.";
    }
    return null;
  }

  function next() {
    const err = validate(step);
    if (err) return setError(err);
    setError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit() {
    for (let i = 0; i < STEPS.length; i++) {
      const err = validate(i);
      if (err) {
        setStep(i);
        return setError(err);
      }
    }
    setError(null);
    startTransition(async () => {
      const res = await submitApplication(data as ApplicationInput);
      if (res.ok && res.reference) {
        setReference(res.reference);
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          /* private mode */
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (!res.ok) {
        setError(res.error);
      }
    });
  }

  /* ── Success ─────────────────────────────────────────────── */

  if (reference) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <Card className="p-10 text-center sm:p-14">
          <span className="mx-auto flex size-16 items-center justify-center bg-emerald-50 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-950">
            <PartyPopper className="size-7" />
          </span>
          <h2 className="mt-6 font-display text-3xl font-extrabold">Application received</h2>
          <p className="mx-auto mt-3 max-w-md text-[var(--text-muted)]">
            The board reviews every application and will reach out about an interview. Keep your
            reference number — screenshot this page.
          </p>

          <div className="mx-auto mt-7 flex w-fit items-center gap-3 border border-dashed border-ax-blue-300 bg-ax-blue-50 px-5 py-3 dark:bg-ax-ink-700">
            <span className="font-display text-xl font-extrabold tracking-wider">{reference}</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(reference);
                toast("Reference copied.", "success");
              }}
              aria-label="Copy reference" className="text-[var(--text-muted)] transition-colors hover:text-ax-blue dark:hover:text-ax-blue-300"
            >
              <Copy className="size-4" />
            </button>
          </div>

          <div className="mx-auto mt-8 max-w-md bg-[var(--bg-subtle)] p-4 text-left text-sm text-[var(--text-muted)]">
            <p className="font-medium text-[var(--text)]">What happens next</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>The board reviews your application.</li>
              <li>You&apos;re invited to a short interview.</li>
              <li>
                Once accepted, your account activates and you log in with the password you just
                set.
              </li>
            </ol>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/">
              <Button variant="outline">Back to site</Button>
            </Link>
            <Link href="/events">
              <Button variant="spark" icon={<ArrowRight className="size-4" />}>
                Browse events
              </Button>
            </Link>
          </div>
        </Card>
      </motion.div>
    );
  }

  if (!open) {
    return (
      <Card className="p-10 text-center">
        <h2 className="font-display text-2xl font-bold">Applications are closed</h2>
        <p className="mx-auto mt-3 max-w-md text-[var(--text-muted)]">
          Recruitment runs in cycles each semester. Follow ActiveX on social media and we&apos;ll
          announce the next one.
        </p>
      </Card>
    );
  }

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div>
      {/* Stepper */}
      <div className="mb-8">
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.key}>
              <button
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
                className={cn("flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                  i === step && "bg-ax-blue text-white",
                  i < step && "text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40",
                  i > step && "text-[var(--text-muted)]",
                )}
              >
                <span
                  className={cn("flex size-5 items-center justify-center rounded-full text-[11px] font-bold",
                    i === step && "bg-white/20",
                    i < step && "bg-emerald-600 text-white",
                    i > step && "bg-[var(--bg-subtle)]",
                  )}
                >
                  {i < step ? <Check className="size-3" /> : i + 1}
                </span>
                {s.label}
              </button>
              {i < STEPS.length - 1 && (
                <span className="h-px w-4 shrink-0 bg-[var(--border)]" />
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-ax-blue to-ax-yellow" animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {restored && step === 0 && (
        <div className="mb-5 flex items-center gap-2.5 border border-ax-blue-300/50 bg-ax-blue-50 p-3.5 text-sm dark:bg-ax-ink-700">
          <CheckCircle2 className="size-4 shrink-0 text-ax-blue dark:text-ax-blue-300" />
          We restored your saved answers. Re-enter your password to continue.
        </div>
      )}

      {error && (
        <motion.div
          role="alert" initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex items-start gap-2.5 border border-rose-400/40 bg-rose-50 p-3.5 text-sm text-rose-900 dark:bg-rose-950/40 dark:text-rose-100"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </motion.div>
      )}

      <Card className="p-6 sm:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* ── Step 1: personal ───────────────────────── */}
            {step === 0 && (
              <>
                <StepTitle
                  title="Tell us who you are" description="Use your university email — it's how you'll log in once you're accepted."
                />
                <div className="grid gap-x-5 sm:grid-cols-2">
                  <Field label="Full name" required className="sm:col-span-2">
                    <Input
                      value={data.name}
                      onChange={(e) => set("name", e.target.value)}
                      placeholder="Your name as it appears at MIU" autoComplete="name"
                    />
                  </Field>
                  <Field label="MIU email" required>
                    <Input
                      type="email" value={data.email}
                      onChange={(e) => set("email", e.target.value)}
                      placeholder={`you@${CLUB.emailDomain}`}
                      autoComplete="email"
                    />
                  </Field>
                  <Field label="Student ID" required>
                    <Input
                      value={data.studentId}
                      onChange={(e) => set("studentId", e.target.value)}
                      placeholder="e.g. 2021/12345"
                    />
                  </Field>
                  <Field label="Phone / WhatsApp" required>
                    <Input
                      value={data.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      placeholder="01X XXXX XXXX" autoComplete="tel"
                    />
                  </Field>
                  <Field label="Date of birth">
                    <Input
                      type="date" value={data.dateOfBirth}
                      onChange={(e) => set("dateOfBirth", e.target.value)}
                    />
                  </Field>
                  <Field label="Faculty">
                    <Select value={data.faculty} onChange={(e) => set("faculty", e.target.value)}>
                      <option value="">Select…</option>
                      {FACULTIES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Major">
                    <Input
                      value={data.major}
                      onChange={(e) => set("major", e.target.value)}
                      placeholder="e.g. Mechatronics"
                    />
                  </Field>
                  <Field label="Academic year">
                    <Select
                      value={data.academicYear}
                      onChange={(e) => set("academicYear", e.target.value)}
                    >
                      <option value="">Select…</option>
                      {ACADEMIC_YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Gender" hint="Optional — helps with team allocation.">
                    <Select value={data.gender} onChange={(e) => set("gender", e.target.value)}>
                      <option value="">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </Select>
                  </Field>
                </div>

                <div className="mt-2 border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                  <p className="mb-4 text-sm font-medium">
                    Set a password — you&apos;ll use it to log in once you&apos;re accepted.
                  </p>
                  <div className="grid gap-x-5 sm:grid-cols-2">
                    <Field label="Password" required hint="At least 8 characters.">
                      <Input
                        type="password" value={data.password}
                        onChange={(e) => set("password", e.target.value)}
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Confirm password" required>
                      <Input
                        type="password" value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                    </Field>
                  </div>
                </div>
              </>
            )}

            {/* ── Step 2: department ─────────────────────── */}
            {step === 1 && (
              <>
                <StepTitle
                  title="Where do you want to work?" description="Every department does the same kind of work on the platform — pick where your skills fit best. Rank three."
                />

                <div className="space-y-5">
                  {([1, 2, 3] as const).map((n) => {
                    const key = `choice${n}` as "choice1" | "choice2" | "choice3";
                    const taken = (["choice1", "choice2", "choice3"] as const)
                      .filter((k) => k !== key)
                      .map((k) => data[k]);
                    return (
                      <div key={key}>
                        <Label required={n === 1}>
                          {n === 1 ? "First" : n === 2 ? "Second" : "Third"} choice
                        </Label>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {departments.map((d) => {
                            const active = data[key] === d._id;
                            const disabled = taken.includes(d._id);
                            return (
                              <button
                                key={d._id}
                                type="button" disabled={disabled}
                                onClick={() => set(key, active ? "" : d._id)}
                                className={cn(" border p-3 text-left transition-all active:scale-[0.98]",
                                  active
                                    ? "border-transparent text-white shadow-[var(--shadow-ax)]"
                                    : "border-[var(--border)] hover:border-ax-blue-300",
                                  disabled && "cursor-not-allowed opacity-35",
                                )}
                                style={active ? { background: d.color } : undefined}
                              >
                                <span className="block text-sm font-semibold">{d.name}</span>
                                <span
                                  className={cn("mt-0.5 block text-[11px]",
                                    active ? "text-white/75" : "text-[var(--text-muted)]",
                                  )}
                                >
                                  {d.memberCount} members
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 space-y-3 bg-[var(--bg-subtle)] p-4">
                  <Checkbox
                    checked={data.openToOther}
                    onChange={(e) => set("openToOther", e.target.checked)}
                    label="I'd accept a different department if my choices are full"
                  />
                  <Checkbox
                    checked={data.openToDelegate}
                    onChange={(e) => set("openToDelegate", e.target.checked)}
                    label="I'd join as a delegate if no department has room"
                  />
                  <p className="pl-7 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {DELEGATE.description}
                  </p>
                </div>
              </>
            )}

            {/* ── Step 3: sport background ───────────────── */}
            {step === 2 && (
              <>
                <StepTitle
                  title="Your sport background" description="This shapes which teams and events we recommend to you. There's no wrong answer."
                />

                <Field label="Have you practised any sport before?" required>
                  <div className="flex gap-2.5">
                    {[
                      { v: true, l: "Yes" },
                      { v: false, l: "No" },
                    ].map((o) => (
                      <button
                        key={String(o.v)}
                        type="button" onClick={() => setSport("hasPracticed", o.v)}
                        className={cn("flex-1  border px-4 py-3 text-sm font-semibold transition-all active:scale-[0.98]",
                          data.sportBackground.hasPracticed === o.v
                            ? "border-ax-blue bg-ax-blue text-white"
                            : "border-[var(--border)] hover:border-ax-blue-300",
                        )}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                </Field>

                <AnimatePresence mode="wait">
                  {data.sportBackground.hasPracticed ? (
                    <motion.div
                      key="yes" initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <Field label="Which sports?" required>
                        <PillSelect
                          options={SPORTS}
                          value={data.sportBackground.sports}
                          onChange={(v) => setSport("sports", v)}
                        />
                      </Field>

                      <div className="grid gap-x-5 sm:grid-cols-2">
                        <Field label="Years of experience">
                          <Input
                            type="number" min={0}
                            max={40}
                            value={data.sportBackground.yearsExperience}
                            onChange={(e) => setSport("yearsExperience", Number(e.target.value))}
                          />
                        </Field>
                        <Field label="Level you played at" required>
                          <Select
                            value={data.sportBackground.level}
                            onChange={(e) => setSport("level", e.target.value)}
                          >
                            <option value="">Select…</option>
                            {SPORT_LEVELS.map((l) => (
                              <option key={l.key} value={l.key}>
                                {l.label}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      </div>

                      <Field>
                        <Checkbox
                          checked={data.sportBackground.stillPracticing}
                          onChange={(e) => setSport("stillPracticing", e.target.checked)}
                          label="I still practise regularly"
                        />
                      </Field>

                      <Field label="Any achievements?" hint="Optional — tournaments, medals, teams.">
                        <Textarea
                          value={data.sportBackground.achievements}
                          onChange={(e) => setSport("achievements", e.target.value)}
                          placeholder="e.g. School football team captain, 2023 regional runner-up"
                        />
                      </Field>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="no" initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <Field
                        label="Interested in trying a sport with us?" hint="We'll use this to recommend sessions on your dashboard."
                      >
                        <PillSelect
                          options={SPORTS}
                          value={data.sportBackground.interestedIn}
                          onChange={(v) => setSport("interestedIn", v)}
                        />
                      </Field>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            {/* ── Step 4: experience ─────────────────────── */}
            {step === 3 && (
              <>
                <StepTitle
                  title="What can you bring?" description="Skills and experience help the board place you where you'll have the most impact."
                />

                <Field label="Skills" hint="Pick everything that applies.">
                  <PillSelect
                    options={SKILLS}
                    value={data.skills}
                    onChange={(v) => set("skills", v)}
                  />
                </Field>

                <Field
                  label="Previous club or volunteering experience" hint="Optional — any club, team, committee or volunteering."
                >
                  <Textarea
                    value={data.previousExperience}
                    onChange={(e) => set("previousExperience", e.target.value)}
                    placeholder="e.g. Organised the faculty sports day in 2024"
                  />
                </Field>

                <div className="grid gap-x-5 sm:grid-cols-2">
                  <Field label="Portfolio link" hint="Behance, Drive, Instagram.">
                    <Input
                      value={data.portfolioUrl}
                      onChange={(e) => set("portfolioUrl", e.target.value)}
                      placeholder="https://"
                    />
                  </Field>
                  <Field label="CV link" hint="A shared Drive or Dropbox link.">
                    <Input
                      value={data.cvUrl}
                      onChange={(e) => set("cvUrl", e.target.value)}
                      placeholder="https://"
                    />
                  </Field>
                </div>
              </>
            )}

            {/* ── Step 5: commitment ─────────────────────── */}
            {step === 4 && (
              <>
                <StepTitle
                  title="Last bit" description="How much time you have, and why you want in."
                />

                <div className="grid gap-x-5 sm:grid-cols-2">
                  <Field label="Hours per week you can give">
                    <Input
                      type="number" min={0}
                      max={60}
                      value={data.hoursPerWeek}
                      onChange={(e) => set("hoursPerWeek", Number(e.target.value))}
                    />
                  </Field>
                  <Field label="How did you hear about us?">
                    <Select
                      value={data.heardFrom}
                      onChange={(e) => set("heardFrom", e.target.value)}
                    >
                      <option value="">Select…</option>
                      {HEARD_FROM.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field label="When are you usually free?">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-md border-separate border-spacing-1">
                      <thead>
                        <tr>
                          <th />
                          {DAYS.map((d) => (
                            <th
                              key={d}
                              className="pb-1 text-[11px] font-semibold text-[var(--text-muted)]"
                            >
                              {d}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {SLOTS.map((slot) => (
                          <tr key={slot}>
                            <td className="pr-2 text-right text-[11px] font-medium text-[var(--text-muted)]">
                              {slot}
                            </td>
                            {DAYS.map((day) => {
                              const key = `${day} ${slot}`;
                              const on = data.availability.includes(key);
                              return (
                                <td key={key}>
                                  <button
                                    type="button" aria-pressed={on}
                                    aria-label={key}
                                    onClick={() =>
                                      set(
                                        "availability",
                                        on
                                          ? data.availability.filter((a) => a !== key)
                                          : [...data.availability, key],
                                      )
                                    }
                                    className={cn("h-8 w-full  border transition-all",
                                      on
                                        ? "border-ax-blue bg-ax-blue"
                                        : "border-[var(--border)] bg-[var(--bg-subtle)] hover:border-ax-blue-300",
                                    )}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Field>

                <Field label="Why do you want to join ActiveX?" required>
                  <Textarea
                    value={data.whyActiveX}
                    onChange={(e) => set("whyActiveX", e.target.value)}
                    placeholder="What draws you to the club?" className="min-h-28"
                  />
                </Field>

                <Field label="Why that department?">
                  <Textarea
                    value={data.whyDepartment}
                    onChange={(e) => set("whyDepartment", e.target.value)}
                    placeholder="What would you do there?"
                  />
                </Field>

                <div className="border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                  <Checkbox
                    checked={data.agreedToConduct}
                    onChange={(e) => set("agreedToConduct", e.target.checked)}
                    label={
                      <>
                        I agree to the ActiveX code of conduct: show up when I commit, respect
                        teammates, opponents and staff, and represent the club well on and off
                        campus.
                      </>
                    }
                  />
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Nav */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-6">
          <Button
            variant="ghost" onClick={back}
            disabled={step === 0 || pending}
            icon={<ArrowLeft className="size-4" />}
          >
            Back
          </Button>

          <span className="text-xs text-[var(--text-muted)]">
            Step {step + 1} of {STEPS.length}
          </span>

          {step < STEPS.length - 1 ? (
            <Button onClick={next} icon={<ArrowRight className="size-4" />}>
              Continue
            </Button>
          ) : (
            <Button
              variant="spark" onClick={submit}
              loading={pending}
              icon={<Send className="size-4" />}
            >
              Submit application
            </Button>
          )}
        </div>
      </Card>

      <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
        Your answers save automatically in this browser as you go.
      </p>
    </div>
  );
}

function StepTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-7">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <p className="mt-1.5 text-sm text-[var(--text-muted)]">{description}</p>
    </div>
  );
}
