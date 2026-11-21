import { afterAll, beforeAll, beforeEach, inject, vi } from "vitest";
import { cookieJar } from "./helpers";

/*
 * Runs before each integration test file is imported. src/lib/db.ts reads
 * MONGODB_URI when it loads, so the variable has to be in place first.
 */
const base = inject("mongoUri").replace(/\/?(\?.*)?$/, "");
const dbName = `ax_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
process.env.MONGODB_URI = `${base}/${dbName}`;

/* Next's request-scoped APIs don't exist outside a request. Stand them in. */
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined),
    set: (name: string, value: string) => void cookieJar.set(name, value),
    delete: (name: string) => void cookieJar.delete(name),
  }),
  headers: async () => new Headers(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw Object.assign(new Error(`NEXT_REDIRECT ${url}`), { url });
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

beforeAll(async () => {
  // The app connects lazily, inside each action. Tests that write fixtures
  // straight to a model would otherwise sit in Mongoose's buffer and time out.
  const { connectDB } = await import("@/lib/db");
  await connectDB();
  const { default: mongoose } = await import("mongoose");
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
});

beforeEach(async () => {
  cookieJar.clear();
  const { default: mongoose } = await import("mongoose");
  const collections = (await mongoose.connection.db?.collections()) ?? [];
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  const mongoose = (await import("mongoose")).default;
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db?.dropDatabase();
    await mongoose.disconnect();
  }
});
