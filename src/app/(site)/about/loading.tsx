/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { ListPageSkeleton, SlabSkeleton, StatRowSkeleton, CardGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <ListPageSkeleton>
      <SlabSkeleton className="min-h-80" />
      <div className="mt-10">
        <StatRowSkeleton />
      </div>
      <div className="mt-16">
        <CardGridSkeleton count={6} height="h-60" />
      </div>
    </ListPageSkeleton>
  );
}
