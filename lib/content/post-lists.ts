/**
 * Views over the list of live posts (getPublishedPosts): featured, topics,
 * series, neighbours and related posts. Pure functions, so every page derives
 * them from the same cached list.
 */
import type { PostSummary } from "./types";

/** Featured posts, by rank (then newest). */
export function featuredPosts(posts: PostSummary[]): PostSummary[] {
  return posts
    .filter((p) => p.isFeatured)
    .toSorted(
      (a, b) =>
        (a.featuredRank ?? Number.MAX_SAFE_INTEGER) -
          (b.featuredRank ?? Number.MAX_SAFE_INTEGER) ||
        b.publishedAt.localeCompare(a.publishedAt)
    );
}

/** Topics used by live posts, most used first. */
export function topicsOf(
  posts: PostSummary[]
): { slug: string; name: string; count: number }[] {
  const counts = new Map<
    string,
    { slug: string; name: string; count: number }
  >();
  for (const tag of posts.flatMap((p) => p.tags)) {
    const entry = counts.get(tag.slug) ?? { ...tag, count: 0 };
    entry.count += 1;
    counts.set(tag.slug, entry);
  }
  return [...counts.values()].toSorted(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
}

export function postsWithTopic(
  posts: PostSummary[],
  slug: string
): PostSummary[] {
  return posts.filter((p) => p.tags.some((t) => t.slug === slug));
}

/** A series' live posts, in part order. */
export function postsInSeries(
  posts: PostSummary[],
  slug: string
): PostSummary[] {
  return posts
    .filter((p) => p.series?.slug === slug)
    .toSorted((a, b) => (a.series?.order ?? 0) - (b.series?.order ?? 0));
}

/** Series with live posts. */
export function seriesOf(posts: PostSummary[]): string[] {
  return [...new Set(posts.flatMap((p) => (p.series ? [p.series.slug] : [])))];
}

/** The next newer and next older live post (the list is newest first). */
export function neighbours(posts: PostSummary[], slug: string) {
  const i = posts.findIndex((p) => p.slug === slug);
  if (i === -1) return { newer: null, older: null };
  return { newer: posts[i - 1] ?? null, older: posts[i + 1] ?? null };
}

/**
 * Up to `limit` other posts, most shared topics first, then newest. Posts
 * with nothing in common fill the remaining places.
 */
export function relatedPosts(
  posts: PostSummary[],
  post: Pick<PostSummary, "slug" | "tags">,
  limit = 3
): PostSummary[] {
  const mine = new Set(post.tags.map((t) => t.slug));
  return posts
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({ p, shared: p.tags.filter((t) => mine.has(t.slug)).length }))
    .toSorted(
      (a, b) =>
        b.shared - a.shared || b.p.publishedAt.localeCompare(a.p.publishedAt)
    )
    .slice(0, limit)
    .map(({ p }) => p);
}
