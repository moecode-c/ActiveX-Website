/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, BadgeGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="space-y-8">
      <Skel striped className="h-9 w-48" />
      <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <Skel className="size-32" />
          <div className="flex-1">
            <Skel className="h-3 w-24" />
            <Skel className="mt-3 h-9 w-48" />
            <Skel className="mt-4 h-3.5 w-64" />
          </div>
        </div>
      </div>
      <BadgeGridSkeleton count={12} />
    </div>
  );
}
