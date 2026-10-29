/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, StatRowSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skel striped className="h-9 w-56" />
      <StatRowSkeleton />
      <TableSkeleton rows={8} columns={5} />
    </div>
  );
}
