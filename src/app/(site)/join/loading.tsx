/* Suspense fallback for this route. Shaped like the real page so the
   layout does not jump when the data lands. */
import { PageHeaderSkeleton, Skel, SkelLines } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
      <PageHeaderSkeleton lines={1} />
      <div className="mt-10">
        <div className="mb-8 flex items-center gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skel key={i} className="h-7 w-24" />
          ))}
        </div>
        <div className="border-2 border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8">
          <Skel className="h-7 w-56" />
          <SkelLines lines={1} className="mt-3" />
          <div className="mt-8 grid gap-x-5 gap-y-6 sm:grid-cols-2">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i}>
                <Skel className="h-2.5 w-20" />
                <Skel className="mt-2 h-11 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
