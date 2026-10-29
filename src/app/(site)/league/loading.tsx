/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { ListPageSkeleton, SlabSkeleton, CardGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <ListPageSkeleton>
      <SlabSkeleton className="mb-10 border-2 border-[var(--border)]" />
      <CardGridSkeleton count={3} />
    </ListPageSkeleton>
  );
}
