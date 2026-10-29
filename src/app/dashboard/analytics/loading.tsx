/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, StatRowSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skel striped className="h-9 w-44" />
      <StatRowSkeleton />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skel className="h-64" />
        <Skel className="h-64 lg:col-span-2" />
      </div>
      <Skel className="h-44" />
    </div>
  );
}
