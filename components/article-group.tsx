import { PostGrid } from "@/components/blog/post-card";
import type { PostSummary } from "@/lib/content";
import SubDuedHeader from "./subdued-header";

/** Posts grouped by publish year (UTC), newest year first. */
function byYear(posts: PostSummary[]): [string, PostSummary[]][] {
  const groups = new Map<string, PostSummary[]>();
  for (const post of posts) {
    const year = post.publishedAt.slice(0, 4);
    groups.set(year, [...(groups.get(year) ?? []), post]);
  }
  return [...groups.entries()]
    .toSorted(([a], [b]) => b.localeCompare(a))
    .map(([year, list]) => [
      year,
      list.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    ]);
}

export default function ArticleGroup({ posts }: { posts: PostSummary[] }) {
  return (
    <section className="space-y-4">
      {byYear(posts).map(([year, list]) => (
        <div key={year} className="relative pt-[3rem] pb-[4rem] bmd:pt-[8rem]">
          <SubDuedHeader className="absolute top-[-1.25rem] right-0 z-[-1] text-[6rem] sm:top-[-2.1875rem] md:text-[15rem]">
            {year}
          </SubDuedHeader>
          <PostGrid posts={list} />
        </div>
      ))}
    </section>
  );
}
