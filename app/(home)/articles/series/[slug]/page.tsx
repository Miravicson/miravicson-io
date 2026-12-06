import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { postDate, readingTime } from "@/components/blog/format";
import Header from "@/components/header";
import { PostBody } from "@/lib/blog/render";
import {
  getPublishedPosts,
  getSeriesInfo,
  postsInSeries,
  seriesOf,
} from "@/lib/content";
import { FEED_LINKS } from "@/lib/feeds/links";

/** Cache Components needs at least one param; this one can't be a slug. */
const NONE = "__none__";

export async function generateStaticParams() {
  const slugs = seriesOf(await getPublishedPosts());
  return (slugs.length ? slugs : [NONE]).map((slug) => ({ slug }));
}

/** The series and its live posts in order, or null (404). */
async function load(slug: string) {
  const [series, all] = await Promise.all([
    getSeriesInfo(slug),
    getPublishedPosts(),
  ]);
  const posts = postsInSeries(all, slug);
  return series && posts.length ? { series, posts } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/articles/series/[slug]">): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return {};
  return {
    title: data.series.title,
    description: `A ${data.posts.length}-part series by Victor Ughonu.`,
    alternates: {
      canonical: `/articles/series/${data.series.slug}`,
      types: FEED_LINKS,
    },
  };
}

export default async function SeriesPage({
  params,
}: PageProps<"/articles/series/[slug]">) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { series, posts } = data;
  return (
    <>
      <Header>
        <p className="mb-2 text-[1rem] font-normal">
          <Link href="/articles" className="underline underline-offset-4">
            Articles
          </Link>{" "}
          / Series · {posts.length} parts
        </p>
        <h1 className="m-0 text-[1em] leading-[1.2] font-bold">
          {series.title}
        </h1>
      </Header>
      <section className="ssm:grid ssm:grid-cols-article">
        <div className="pt-[2rem] pb-[4rem] ssm:col-start-2">
          {series.descriptionMd ? (
            <PostBody markdown={series.descriptionMd} />
          ) : null}
          <ol className="mt-[2rem] flex flex-col gap-6">
            {posts.map((p, i) => (
              <li key={p.slug} className="flex gap-5">
                <span className="w-8 shrink-0 text-[1.5rem] leading-none font-bold text-secondary-text">
                  {i + 1}
                </span>
                <div>
                  <Link
                    href={`/articles/${p.slug}`}
                    className="text-[1.125rem] font-medium underline-offset-4 hover:underline"
                  >
                    {p.title}
                  </Link>
                  <p className="mt-1 text-[0.8125rem] text-secondary-text">
                    {[postDate(p.publishedAt), readingTime(p.readingTimeMin)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {p.excerpt ? (
                    <p className="mt-2 line-clamp-2 text-[0.9375rem] text-paragraph-text opacity-75">
                      {p.excerpt}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
