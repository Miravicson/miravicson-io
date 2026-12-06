import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { MEDIA_COLUMNS, urlOrNull } from "./media";
import type { PostDetail, PostSummary } from "./types";

// RLS shows anonymous readers published posts whose publish time has passed,
// and archived posts (readable by URL, not listed).
// TODO(4b): scheduled posts need the cache to expire at their publish time.

const SUMMARY = `slug, title, subtitle, excerpt, published_at, reading_time_min, status, cover:cover_id(${MEDIA_COLUMNS}), tags:post_tags(sort_order, tag:tag_id(slug, name))`;

type Row = {
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  published_at: string | null;
  reading_time_min: number | null;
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
  };
}

/** Published posts, newest first (archived posts are not listed). */
export async function getPublishedPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(SUMMARY)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Could not load posts: ${error.message}`);
  return (data as unknown as Row[]).map(toSummary);
}

/** Slugs to prerender: every post a visitor can open (published + archived). */
export async function getPostSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("slug");
  if (error) throw new Error(`Could not load post slugs: ${error.message}`);
  return data.map((p) => p.slug);
}

/** A readable post by slug, or null. */
export async function getPost(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag("posts", `post:${slug}`);
  cacheLife("max");
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(
      `${SUMMARY}, body_md, cover_alt, seo_title, seo_description, noindex, canonical_url, content_updated_at, cover_media:cover_id(id, alt, width, height)`
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load the post: ${error.message}`);
  if (!data) return null;
  const row = data as unknown as Row & {
    body_md: string;
    cover_alt: string | null;
    seo_title: string | null;
    seo_description: string | null;
    noindex: boolean;
    canonical_url: string | null;
    content_updated_at: string | null;
    status: string;
    cover_media: {
      id: string;
      alt: string;
      width: number | null;
      height: number | null;
    } | null;
  };
  return {
    ...toSummary(row),
    bodyMd: row.body_md,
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
  };
}

/** The current slug for a renamed post (post_slug_redirects), or null. */
export async function getRedirectedSlug(
  oldSlug: string
): Promise<string | null> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const { data, error } = await createPublicClient()
    .from("post_slug_redirects")
    .select("post:post_id(slug)")
    .eq("old_slug", oldSlug)
    .maybeSingle();
  if (error) throw new Error(`Could not check redirects: ${error.message}`);
  return (data?.post as { slug: string } | null)?.slug ?? null;
}
