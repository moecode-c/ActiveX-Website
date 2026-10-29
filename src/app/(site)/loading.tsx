/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { SlabSkeleton, StatRowSkeleton, EventsGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <SlabSkeleton className="min-h-[70vh]" />
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <StatRowSkeleton />
        <div className="mt-20">
          <EventsGridSkeleton count={3} />
        </div>
      </div>
    </>
  );
}
