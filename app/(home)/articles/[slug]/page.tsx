import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { postDate, readingTime, wasUpdated } from "@/components/blog/format";
import { PostGrid } from "@/components/blog/post-card";
import { TopicChips } from "@/components/blog/topic-chips";
import Header from "@/components/header";
import { Figure } from "@/lib/blog/components/image/render";
import type { TocEntry } from "@/lib/blog/pipeline";
import { PostBody } from "@/lib/blog/render";
import { postToc } from "@/lib/blog/tree";
import {
  getPost,
  getPostSlugs,
  getProfile,
  getPublishedPosts,
  getRedirectedSlug,
  getSiteUrl,
  neighbours,
  type PostDetail,
  type PostSummary,
  postsInSeries,
  relatedPosts,
} from "@/lib/content";
import { getPostPreview, isPreview } from "@/lib/content/preview";
import { FEED_LINKS } from "@/lib/feeds/links";

/** A table of contents is shown only for posts with at least this many. */
const MIN_TOC_HEADINGS = 3;

/**
 * With Cache Components the build fails if this returns no params, which
 * happens whenever nothing is published. The placeholder can't be a real slug
 * (slugs are [a-z0-9-]), so it renders the 404.
 */
const NO_POSTS = "__no-posts__";

export async function generateStaticParams() {
  const slugs = await getPostSlugs();
  return (slugs.length ? slugs : [NO_POSTS]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt;
  return {
    title,
    description,
    alternates: {
      canonical: post.canonicalUrl ?? `/articles/${post.slug}`,
      types: FEED_LINKS,
    },
    robots: post.noindex ? { index: false, follow: true } : undefined,
    // Images come from ./opengraph-image.tsx and ./twitter-image.tsx.
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? undefined,
      tags: post.tags.map((t) => t.name),
    },
  };
}

/** schema.org BlogPosting, for search engines. */
async function StructuredData({ post }: { post: PostDetail }) {
  const [site, profile] = await Promise.all([getSiteUrl(), getProfile()]);
  const url = `${site}/articles/${post.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription ?? post.excerpt,
    url,
    mainEntityOfPage: url,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    image: post.ogImageUrl ?? post.cover?.url ?? undefined,
    keywords: post.tags.map((t) => t.name).join(", ") || undefined,
    ...(post.readingTimeMin
      ? { timeRequired: `PT${post.readingTimeMin}M` }
      : {}),
    author: { "@type": "Person", name: profile.name, url: site },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output is safe here once `<` is escaped.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

function TableOfContents({ toc }: { toc: TocEntry[] }) {
  return (
    <details
      open
      className="mb-[2rem] rounded-md border border-secondary-text/20 px-5 py-4"
    >
      <summary className="cursor-pointer text-[0.8125rem] font-medium tracking-widest text-secondary-text uppercase">
        On this page
      </summary>
      <ol className="mt-3 flex flex-col gap-1.5 text-[0.9375rem]">
        {toc.map((h) => (
          <li key={h.id} className={h.depth === 3 ? "pl-4" : undefined}>
            <a
              href={`#${h.id}`}
              className="text-paragraph-text underline-offset-4 hover:text-primary-text hover:underline"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}

function SeriesBox({
  post,
  parts,
}: {
  post: PostDetail;
  parts: PostSummary[];
}) {
  if (!post.series || parts.length < 2) return null;
  const index = parts.findIndex((p) => p.slug === post.slug);
  return (
    <nav
      aria-label="Series"
      className="mb-[2rem] rounded-md bg-top-background px-5 py-4"
    >
      <p className="text-[0.9375rem] text-paragraph-text">
        {index >= 0 ? `Part ${index + 1} of ${parts.length} in ` : "Part of "}
        <Link
          href={`/articles/series/${post.series.slug}`}
          className="font-medium text-primary-text underline underline-offset-4"
        >
          {post.series.title}
        </Link>
      </p>
      <ol className="mt-3 flex list-decimal flex-col gap-1 pl-5 text-[0.9375rem]">
        {parts.map((p) => (
          <li key={p.slug}>
            {p.slug === post.slug ? (
              <span aria-current="page" className="font-medium">
                {p.title}
              </span>
            ) : (
              <Link
                href={`/articles/${p.slug}`}
                className="text-paragraph-text underline-offset-4 hover:underline"
              >
                {p.title}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Neighbours({
  newer,
  older,
}: {
  newer: PostSummary | null;
  older: PostSummary | null;
}) {
  if (!newer && !older) return null;
  const link = (p: PostSummary, label: string, align: string) => (
    <Link href={`/articles/${p.slug}`} className={`group block ${align}`}>
      <span className="text-[0.8125rem] text-secondary-text">{label}</span>
      <span className="mt-1 block font-medium underline-offset-4 group-hover:underline">
        {p.title}
      </span>
    </Link>
  );
  return (
    <nav
      aria-label="More articles"
      className="grid gap-6 border-t border-secondary-text/20 pt-[2rem] ssm:grid-cols-2"
    >
      <div>{older ? link(older, "← Older", "") : null}</div>
      <div>{newer ? link(newer, "Newer →", "ssm:text-right") : null}</div>
    </nav>
  );
}

export default async function Page({ params }: PageProps<"/articles/[slug]">) {
  const { slug } = await params;
  // Draft preview (admin only, see app/api/draft): the saved post, whatever
  // its status, read through the admin's session and never cached.
  const preview = await isPreview();
  const post = preview ? await getPostPreview(slug) : await getPost(slug);
  if (!post) {
    const current = await getRedirectedSlug(slug);
    if (current) permanentRedirect(`/articles/${current}`);
    notFound();
  }

  const [posts, toc] = await Promise.all([
    getPublishedPosts(),
    postToc(post.bodyMd),
  ]);
  const { newer, older } = neighbours(posts, post.slug);
  const related = relatedPosts(posts, post);
  const parts = post.series ? postsInSeries(posts, post.series.slug) : [];
  const time = readingTime(post.readingTimeMin);
  const updated = wasUpdated(post.publishedAt, post.updatedAt);

  return (
    <>
      {preview ? (
        <form
          action="/api/draft/disable"
          method="post"
          role="status"
          className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 bg-ink px-4 py-2 text-sm text-white"
        >
          <span>
            Draft preview · status: <strong>{post.status}</strong>
          </span>
          <input type="hidden" name="slug" value={post.slug} />
          <button type="submit" className="underline underline-offset-4">
            Exit preview
          </button>
        </form>
      ) : null}
      {preview ? null : <StructuredData post={post} />}
      <Header className="mb-[2rem]">
        <div className="flex flex-col justify-between ssm:grid ssm:grid-cols-article ssm:items-center ssm:justify-start sm:relative sm:translate-y-[-0.5rem] md:translate-y-[-1rem] bmd:translate-y-[-2.5rem]">
          <span className="mb-[0.25rem] text-[1.125rem]">
            <time dateTime={post.publishedAt || undefined}>
              {postDate(post.publishedAt)}
            </time>
          </span>
          <div className="ssm:justify-self-start">
            <h1 className="text-[2.25rem] leading-[1.3] font-medium">
              {post.title}
            </h1>
            {post.subtitle ? (
              <p className="mt-2 text-[1.25rem] leading-[1.4] font-normal text-secondary-text">
                {post.subtitle}
              </p>
            ) : null}
          </div>
        </div>
      </Header>

      <section className="ssm:grid ssm:grid-cols-article">
        <aside className="mb-[2rem] flex flex-col gap-3 text-[0.9375rem] text-secondary-text ssm:pr-8">
          {time ? <p>{time}</p> : null}
          {updated && post.updatedAt ? (
            <p>
              Updated{" "}
              <time dateTime={post.updatedAt}>{postDate(post.updatedAt)}</time>
            </p>
          ) : null}
          <TopicChips topics={post.tags} />
        </aside>
        <div className="ssm:col-start-2">
          <article>
            {post.archived ? (
              <p
                role="note"
                className="mb-[2rem] rounded-md border border-yellow-500/50 bg-yellow-500/10 px-5 py-3 text-[0.9375rem] text-paragraph-text"
              >
                This article is archived. It may be out of date, and it&apos;s
                no longer listed on the site.
              </p>
            ) : null}
            <SeriesBox post={post} parts={parts} />
            {post.showToc && toc.length >= MIN_TOC_HEADINGS ? (
              <TableOfContents toc={toc} />
            ) : null}
            {post.cover ? (
              <Figure item={post.cover} priority className="mt-0" media={{}} />
            ) : null}
            <PostBody markdown={post.bodyMd} />
          </article>
          <div className="mt-[4rem] flex flex-col gap-[4rem] pb-[2rem]">
            <Neighbours newer={newer} older={older} />
            {related.length ? (
              <section aria-labelledby="related">
                <h2
                  id="related"
                  className="mb-[2rem] text-[0.8125rem] font-medium tracking-widest text-secondary-text uppercase"
                >
                  Keep reading
                </h2>
                <PostGrid posts={related} />
              </section>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
