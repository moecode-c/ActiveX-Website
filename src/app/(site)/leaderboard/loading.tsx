/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { ListPageSkeleton, Skel, StatRowSkeleton, TableSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <ListPageSkeleton>
      <StatRowSkeleton />
      <div className="mt-8 border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-6">
        <div className="flex items-end justify-center gap-6">
          {[88, 120, 72].map((h, i) => (
            <div key={i} className="flex flex-1 flex-col items-center" style={{ maxWidth: 160 }}>
              <Skel className="size-14" />
              <Skel className="mt-3 h-3.5 w-24" />
              <Skel className="mt-3 w-full" style={{ height: h }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6">
        <TableSkeleton rows={10} columns={6} />
      </div>
    </ListPageSkeleton>
  );
}
