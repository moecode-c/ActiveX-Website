/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { Skel, SkelLines, CardGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <div className="mb-7">
        <Skel striped className="h-9 w-64" />
        <SkelLines lines={1} className="mt-3" width="34rem" />
      </div>
      <CardGridSkeleton count={6} height="h-56" />
    </>
  );
}
