/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { SlabSkeleton, StatRowSkeleton, BadgeGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
      <div className="pt-10">
        <SlabSkeleton className="min-h-72 border-2 border-[var(--border)]" />
      </div>
      <div className="mt-6">
        <StatRowSkeleton />
      </div>
      <div className="mt-10">
        <BadgeGridSkeleton count={5} />
      </div>
    </div>
  );
}
