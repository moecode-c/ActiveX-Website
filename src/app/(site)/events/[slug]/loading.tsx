/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, SkelLines, SlabSkeleton, StatRowSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <div className="pt-8">
        <Skel className="h-3 w-24" />
      </div>
      <SlabSkeleton className="mt-6 border-2 border-[var(--border)]" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          <StatRowSkeleton count={4} />
          <div>
            <Skel className="h-6 w-48" />
            <SkelLines lines={5} className="mt-4" />
          </div>
        </div>
        <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <Skel className="h-3 w-20" />
          <Skel className="mt-4 h-16 w-full" />
          <Skel className="mt-5 h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
