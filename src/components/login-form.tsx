"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, LogIn } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { login } from "@/app/actions/auth";
import { CLUB } from "@/lib/constants";

const NOTICES: Record<string, string> = {
  inactive: "Your session ended or the account is no longer active. Log in again.",
  forbidden: "You don't have access to that area.",
};

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(notice ? NOTICES[notice] ?? null : null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const res = await login(formData);
      if (res.ok) {
        router.push(res.redirectTo);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {next && <input type="hidden" name="next" value={next} />}

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-50 p-3.5 text-sm text-rose-900 dark:bg-rose-950/40 dark:text-rose-100"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Field label="MIU email" required>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={`you@${CLUB.emailDomain}`}
        />
      </Field>

      <Field label="Password" required>
        <div className="relative">
          <Input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <Button
        type="submit"
        size="lg"
        className="mt-2 w-full"
        loading={pending}
        icon={<LogIn className="size-4" />}
      >
        Log in
      </Button>

      <p className="mt-5 text-center text-xs leading-relaxed text-[var(--text-muted)]">
        Forgot your password? ActiveX has no email service — ask the President or a Vice
        President to reset it from the admin dashboard.
      </p>
    </form>
  );
}
