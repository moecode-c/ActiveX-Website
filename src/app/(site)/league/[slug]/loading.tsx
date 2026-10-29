/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, SlabSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <div className="pt-8">
        <Skel className="h-3 w-28" />
      </div>
      <SlabSkeleton className="mt-6 border-2 border-[var(--border)]" />
      <div className="mt-8">
        <div className="mb-6 flex gap-6 border-b-2 border-[var(--border)] pb-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skel key={i} className="h-3 w-20" />
          ))}
        </div>
        <TableSkeleton rows={10} columns={6} />
      </div>
    </div>
  );
}
