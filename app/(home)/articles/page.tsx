import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ArticleGroup from "@/components/article-group";
import { PostGrid } from "@/components/blog/post-card";
import { SearchForm } from "@/components/blog/search-form";
import { TopicChips } from "@/components/blog/topic-chips";
import Header from "@/components/header";
import {
  featuredPosts,
  getPublishedPosts,
  type PostSummary,
  searchPosts,
  topicsOf,
} from "@/lib/content";
import { FEED_LINKS } from "@/lib/feeds/links";

export const metadata: Metadata = {
  title: "Articles",
  description:
    "Where Victor Ughonu shares his thoughts about technology, work and life.",
  alternates: { canonical: "/articles", types: FEED_LINKS },
};

function AllPosts({ posts }: { posts: PostSummary[] }) {
  const featured = featuredPosts(posts);
  const rest = posts.filter((p) => !p.isFeatured);
  return (
    <>
      {featured.length ? (
        <section aria-labelledby="featured" className="pt-[3rem]">
          <h2
            id="featured"
            className="mb-[2rem] text-[0.8125rem] font-medium tracking-widest text-secondary-text uppercase"
          >
            Featured
          </h2>
          <PostGrid posts={featured} />
        </section>
      ) : null}
      {rest.length ? (
        <ArticleGroup posts={rest} />
      ) : featured.length ? null : (
        <p className="py-[4rem] text-paragraph-text">
          No articles yet. Check back soon.
        </p>
      )}
    </>
  );
}

/** The list, or search results when the URL has `?q=`. */
async function Results({
  searchParams,
  posts,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
  posts: PostSummary[];
}) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  if (!q) return <AllPosts posts={posts} />;
  const found = await searchPosts(q);
  return (
    <section aria-live="polite" className="pt-[3rem] pb-[4rem]">
      <p className="mb-[2rem] text-paragraph-text">
        {found.length === 0
          ? "No articles match "
          : `${found.length} ${found.length === 1 ? "article matches" : "articles match"} `}
        <strong className="text-primary-text">“{q}”</strong>.{" "}
        <Link href="/articles" className="underline underline-offset-4">
          Show all articles
        </Link>
      </p>
      {found.length ? <PostGrid posts={found} /> : null}
    </section>
  );
}

export default async function Articles({
  searchParams,
}: PageProps<"/articles">) {
  const posts = await getPublishedPosts();
  const topics = topicsOf(posts);
  return (
    <>
      <Header>
        <h1 className="m-0 text-[1em] leading-none font-bold">Articles</h1>
      </Header>
      <div className="flex flex-col gap-6 pt-[2rem]">
        <SearchForm />
        <TopicChips topics={topics} />
      </div>
      {/* The full list is the prerendered fallback, so the page is complete
          before the search parameters are known. */}
      <Suspense fallback={<AllPosts posts={posts} />}>
        <Results searchParams={searchParams} posts={posts} />
      </Suspense>
    </>
  );
}
