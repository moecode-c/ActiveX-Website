/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Skel className="h-3 w-24" />
      <div className="mt-5 border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <Skel className="h-5 w-40" />
            <Skel className="mt-2 h-2.5 w-28" />
          </div>
          <Skel className="h-10 w-24" />
        </div>
      </div>
      <div className="mt-5 flex gap-1.5">
        {Array.from({ length: 10 }, (_, i) => (
          <Skel key={i} className="h-1.5 flex-1" />
        ))}
      </div>
      <div className="mt-5 border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8">
        <Skel className="h-7 w-full" />
        <Skel className="mt-3 h-7 w-2/3" />
        <div className="mt-8 grid gap-2.5 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skel key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
