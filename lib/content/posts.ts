import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { Database } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";
import { MEDIA_COLUMNS, urlOrNull } from "./media";
import type {
  FeedPost,
  PostDetail,
  PostSummary,
  SeriesInfo,
  Topic,
} from "./types";

// RLS shows anonymous readers posts that are published, or scheduled with a
// publish time in the past, and archived posts (readable by URL, not listed).
//
// Caching: admin saves refresh these through updateTag. A scheduled post goes
// live with no save, so every getter also expires at the next scheduled
// publish time (scheduleAwareLife).

const LISTED = ["published", "scheduled"] as const;

/**
 * cacheLife("max"), or a lifetime that ends when the next scheduled post goes
 * live. Call inside a "use cache" scope.
 */
async function scheduleAwareLife() {
  const { data, error } = await createPublicClient().rpc(
    "next_scheduled_post_at"
  );
  if (error) throw new Error(`Could not check the schedule: ${error.message}`);
  if (!data) {
    cacheLife("max");
    return;
  }
  const seconds = Math.max(
    60,
    Math.ceil((new Date(data).getTime() - Date.now()) / 1000)
  );
  cacheLife({ revalidate: seconds, expire: seconds + 3600 });
}

const SUMMARY = `slug, title, subtitle, excerpt, published_at, reading_time_min, status, is_featured, featured_rank, series_order, series:series_id(slug, title), cover:cover_id(${MEDIA_COLUMNS}), tags:post_tags(sort_order, tag:tag_id(slug, name))`;

type Row = {
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  published_at: string | null;
  reading_time_min: number | null;
  is_featured: boolean;
  featured_rank: number | null;
  series_order: number | null;
  series: { slug: string; title: string } | null;
  cover: Parameters<typeof urlOrNull>[0];
  tags: { sort_order: number; tag: { slug: string; name: string } | null }[];
};

function toSummary(p: Row): PostSummary {
  return {
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle,
    excerpt: p.excerpt ?? "",
    publishedAt: p.published_at ?? "",
    readingTimeMin: p.reading_time_min,
    coverUrl: urlOrNull(p.cover),
    tags: p.tags
      .toSorted((a, b) => a.sort_order - b.sort_order)
      .flatMap((t) => (t.tag ? [t.tag] : [])),
    isFeatured: p.is_featured,
    featuredRank: p.featured_rank,
    series: p.series ? { ...p.series, order: p.series_order ?? 0 } : null,
  };
}

/** Live posts, newest first (archived posts are not listed). */
export async function getPublishedPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheTag("posts");
  await scheduleAwareLife();
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(SUMMARY)
    .in("status", LISTED)
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Could not load posts: ${error.message}`);
  return (data as unknown as Row[]).map(toSummary);
}

/** Slugs to prerender: every post a visitor can open (published + archived). */
export async function getPostSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("posts");
  await scheduleAwareLife();
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("slug");
  if (error) throw new Error(`Could not load post slugs: ${error.message}`);
  return data.map((p) => p.slug);
}

const DETAIL = `${SUMMARY}, body_md, cover_alt, seo_title, seo_description, noindex, canonical_url, content_updated_at, show_toc, og:og_image_id(${MEDIA_COLUMNS}), cover_media:cover_id(id, alt, width, height)`;

type DetailRow = Row & {
  body_md: string;
  cover_alt: string | null;
  seo_title: string | null;
  seo_description: string | null;
  noindex: boolean;
  canonical_url: string | null;
  content_updated_at: string | null;
  show_toc: boolean;
  og: Parameters<typeof urlOrNull>[0];
  status: string;
  cover_media: {
    id: string;
    alt: string;
    width: number | null;
    height: number | null;
  } | null;
};

/** The post query, shared by the cached getter and the draft preview. */
export async function queryPost(
  client: SupabaseClient<Database>,
  slug: string
): Promise<PostDetail | null> {
  const { data, error } = await client
    .from("posts")
    .select(DETAIL)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load the post: ${error.message}`);
  if (!data) return null;
  const row = data as unknown as DetailRow;
  return {
    ...toSummary(row),
    bodyMd: row.body_md,
    status: row.status as PostDetail["status"],
    archived: row.status === "archived",
    cover: row.cover_media
      ? {
          url: urlOrNull(row.cover) ?? "",
          alt: row.cover_alt ?? row.cover_media.alt,
          width: row.cover_media.width,
          height: row.cover_media.height,
        }
      : null,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    noindex: row.noindex,
    canonicalUrl: row.canonical_url,
    updatedAt: row.content_updated_at,
    showToc: row.show_toc,
    ogImageUrl: urlOrNull(row.og),
  };
}

/** A readable post by slug, or null. */
export async function getPost(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag("posts", `post:${slug}`);
  await scheduleAwareLife();
  return queryPost(createPublicClient(), slug);
}

/** The current slug for a renamed post (post_slug_redirects), or null. */
export async function getRedirectedSlug(
  oldSlug: string
): Promise<string | null> {
  "use cache";
  cacheTag("posts");
  await scheduleAwareLife();
  const { data, error } = await createPublicClient()
    .from("post_slug_redirects")
    .select("post:post_id(slug)")
    .eq("old_slug", oldSlug)
    .maybeSingle();
  if (error) throw new Error(`Could not check redirects: ${error.message}`);
  return (data?.post as { slug: string } | null)?.slug ?? null;
}

/** A topic by slug (only topics, not skill or domain tags), or null. */
export async function getTopic(slug: string): Promise<Topic | null> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const { data, error } = await createPublicClient()
    .from("tags")
    .select("slug, name, description")
    .eq("group", "topic")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load the topic: ${error.message}`);
  return data;
}

/** A series by slug, or null. */
export async function getSeriesInfo(slug: string): Promise<SeriesInfo | null> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const { data, error } = await createPublicClient()
    .from("series")
    .select(`slug, title, description_md, cover:cover_id(${MEDIA_COLUMNS})`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load the series: ${error.message}`);
  if (!data) return null;
  return {
    slug: data.slug,
    title: data.title,
    descriptionMd: data.description_md,
    coverUrl: urlOrNull(data.cover as Parameters<typeof urlOrNull>[0]),
  };
}

/**
 * Live posts matching a search, newest first. Uses the `search` column
 * (Postgres full-text search, English stemming) with web-search syntax:
 * `"exact phrase"`, `-exclude`, `this or that`.
 */
export async function searchPosts(query: string): Promise<PostSummary[]> {
  "use cache";
  cacheTag("posts");
  await scheduleAwareLife();
  const q = query.trim().slice(0, 200);
  if (!q) return [];
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(SUMMARY)
    .in("status", LISTED)
    .textSearch("search", q, { type: "websearch", config: "english" })
    .order("published_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not search posts: ${error.message}`);
  return (data as unknown as Row[]).map(toSummary);
}

/** The newest live posts with their bodies, for the feeds. */
export async function getFeedPosts(limit = 20): Promise<FeedPost[]> {
  "use cache";
  cacheTag("posts");
  await scheduleAwareLife();
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(`${SUMMARY}, body_md, content_updated_at`)
    .in("status", LISTED)
    .eq("noindex", false)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load the feed: ${error.message}`);
  return (
    data as unknown as (Row & {
      body_md: string;
      content_updated_at: string | null;
    })[]
  ).map((row) => ({
    ...toSummary(row),
    bodyMd: row.body_md,
    updatedAt: row.content_updated_at,
  }));
}
