import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui";
import { Logo, Stamp } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Link href="/" className="mb-10">
        <Logo size={32} />
      </Link>

      <Stamp size={180} className="opacity-80" />

      <h1 className="mt-10 font-display text-5xl font-extrabold tracking-tight">404</h1>
      <p className="mt-3 max-w-sm text-[var(--text-muted)]">
        This page isn&apos;t here. It didn&apos;t quit — it just never existed.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/">
          <Button variant="spark" icon={<ArrowLeft className="size-4" />}>
            Back home
          </Button>
        </Link>
        <Link href="/events">
          <Button variant="outline">Browse events</Button>
        </Link>
      </div>
    </div>
  );
}
