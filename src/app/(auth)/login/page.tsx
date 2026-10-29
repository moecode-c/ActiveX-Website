import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { Logo, Stamp } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/auth";
import { CLUB } from "@/lib/constants";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  if (session?.status === "active") redirect("/dashboard");

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Form side */}
      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Logo size={28} />
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <h1 className="font-display text-3xl font-extrabold tracking-tight">Welcome back</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Log in with your MIU email and the password you set when you applied.
            </p>

            <div className="mt-8">
              <LoginForm next={sp.next} notice={sp.error} />
            </div>

            <p className="mt-8 text-center text-sm text-[var(--text-muted)]">
              Not a member yet?{" "}
              <Link href="/join" className="font-semibold text-ax-blue hover:underline dark:text-ax-yellow">
                Apply to join
              </Link>
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] transition-colors hover:text-ax-blue"
        >
          <ArrowLeft className="size-4" /> Back to site
        </Link>
      </div>

      {/* Brand side */}
      <div className="relative hidden items-center justify-center overflow-hidden lg:flex">
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(140deg, #203FD7 0%, #162B93 60%, #0B1033 100%)" }}
        />
        <div className="ax-grid-bg absolute inset-0 opacity-10" />
        <div className="relative px-12 text-center text-white">
          <div
            className="mx-auto w-fit rounded-full bg-white/95 p-6"
            style={{ animation: "var(--animate-float)" }}
          >
            <Stamp size={260} />
          </div>
          <h2 className="mt-10 font-display text-3xl font-extrabold">{CLUB.tagline}</h2>
          <p className="mt-3 text-white/70">
            Your streak, badges and XP are waiting exactly where you left them.
          </p>
        </div>
      </div>
    </div>
  );
}
