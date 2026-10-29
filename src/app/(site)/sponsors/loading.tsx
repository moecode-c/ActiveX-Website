/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { ListPageSkeleton, CardGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <ListPageSkeleton>
      <CardGridSkeleton count={8} height="h-44" columns="sm:grid-cols-2 lg:grid-cols-4" />
    </ListPageSkeleton>
  );
}
