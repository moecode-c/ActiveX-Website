/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, CardGridSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="space-y-8">
      <Skel striped className="h-9 w-40" />
      <CardGridSkeleton count={3} height="h-64" />
      <TableSkeleton rows={6} columns={4} />
    </div>
  );
}
