/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { ListPageSkeleton, CardGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <ListPageSkeleton>
      <CardGridSkeleton count={4} height="h-80" columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" />
    </ListPageSkeleton>
  );
}
