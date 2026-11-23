/* Suspense fallback for this route: an empty page where the issue opens. */
import { Skel } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-10 sm:py-10">
      <Skel className="mb-4 h-4 w-32" />
      <Skel striped className="mx-auto aspect-[1/1.35] w-full max-w-[560px]" />
    </div>
  );
}
