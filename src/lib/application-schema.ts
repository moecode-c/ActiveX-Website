import { z } from "zod";
import { CLUB } from "@/lib/constants";

/**
 * Lives outside the server-action file because a "use server" module may only
 * export async functions. The form and the action both validate against this.
 */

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
  /** Join as a delegate — no department — if none of the choices work out. */
  openToDelegate: z.boolean().default(true),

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
