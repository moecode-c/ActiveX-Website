import type { ApplicationInput } from "@/lib/application-schema";
import type { SessionPayload } from "@/lib/jwt";

/** A join-form submission that passes validation. Override what a test is about. */
export function validApplication(over: Partial<ApplicationInput> = {}): ApplicationInput {
  return {
    name: "Test Applicant",
    email: "test.applicant@miuegypt.edu.eg",
    studentId: "2026-0001",
    phone: "+201000000000",
    faculty: "",
    major: "",
    academicYear: "",
    dateOfBirth: "2005-04-12",
    gender: "",
    password: "a-good-password",
    choice1: "hr",
    choice2: "",
    choice3: "",
    openToOther: true,
    openToDelegate: true,
    sportBackground: {
      hasPracticed: true,
      sports: ["Football"],
      yearsExperience: 3,
      level: "Recreational",
      stillPracticing: true,
      achievements: "",
      interestedIn: ["Basketball"],
    },
    previousExperience: "",
    skills: [],
    portfolioUrl: "",
    cvUrl: "",
    hoursPerWeek: 5,
    availability: [],
    whyActiveX: "I want to play more sport and help run events on campus.",
    whyDepartment: "",
    heardFrom: "",
    agreedToConduct: true,
    ...over,
  };
}

export function session(over: Partial<SessionPayload> = {}): SessionPayload {
  return {
    sub: "000000000000000000000001",
    name: "Test User",
    username: "test.user",
    role: "member",
    department: null,
    status: "active",
    ...over,
  };
}
