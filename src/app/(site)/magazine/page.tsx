import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/ui";
import { getPublishedIssues } from "@/lib/magazine-queries";
import { readableInk, type IssueSummaryVM } from "@/lib/magazine";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Magazine",
  description: "The ActiveX magazine: stories, photos and results from the club.",
};

export const dynamic = "force-dynamic";

export default async function MagazinePage() {
  const issues = await getPublishedIssues();

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <PageHeader
        eyebrow="Read"
        title="Magazine"
        description="Stories, photos and results from ActiveX, made by the board. Pick an issue and turn the pages."
      />

      {issues.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
          {issues.map((issue, i) => (
            <IssueCover key={issue._id} issue={issue} eager={i < 4} />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-10"
          icon={<BookOpen className="size-6" />}
          title="The first issue is on its way"
          description="Nothing has been published yet. Check back soon."
        />
      )}
    </div>
  );
}

function IssueCover({ issue, eager }: { issue: IssueSummaryVM; eager: boolean }) {
  return (
    <Link href={`/magazine/${issue.slug}`} className="group block">
      <div className="relative aspect-[1/1.35] overflow-hidden border-2 border-[var(--border)] bg-ax-ink text-white transition-all duration-200 group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:shadow-[6px_6px_0_0_var(--edge)]">
        {issue.coverImage && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={issue.coverImage}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className="absolute inset-0 size-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
        <div className="relative flex h-full flex-col justify-between p-3.5">
          <div className="font-display text-2xl uppercase leading-[0.85] sm:text-3xl">{issue.masthead}</div>
          <div>
            <span
              className="ax-label inline-block px-1.5 py-0.5 text-[10px]"
              style={{ background: issue.accent, color: readableInk(issue.accent) }}
            >
              Issue {issue.issueNumber}
            </span>
            <p className="mt-2 font-display text-lg uppercase leading-[0.95]">{issue.title}</p>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>{issue.publishedAt ? formatDate(issue.publishedAt) : ""}</span>
        <span>{issue.pageCount} pages</span>
      </div>
      {issue.description && (
        <p className="mt-1.5 line-clamp-2 text-sm text-[var(--text-muted)]">{issue.description}</p>
      )}
    </Link>
  );
}
