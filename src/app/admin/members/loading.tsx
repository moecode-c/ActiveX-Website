/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { AdminSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <AdminSkeleton stats={4} />
  );
}
