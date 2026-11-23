import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MagazineReader } from "@/components/magazine/reader";
import { getPublishedIssue } from "@/lib/magazine-queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const issue = await getPublishedIssue(slug);
  if (!issue) return { title: "Issue not found" };
  return {
    title: `${issue.title} · Issue ${issue.issueNumber}`,
    description: issue.description || `Issue ${issue.issueNumber} of ${issue.masthead}.`,
  };
}

export default async function IssuePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const issue = await getPublishedIssue(slug);
  if (!issue) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-20 sm:px-10 sm:py-10">
      <MagazineReader issue={issue} />
    </div>
  );
}
