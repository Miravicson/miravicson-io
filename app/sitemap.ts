import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import {
  getFeedPosts,
  getPublishedPosts,
  getSiteUrl,
  seriesOf,
  topicsOf,
} from "@/lib/content";

const PAGES = ["", "/about", "/work", "/projects", "/resume", "/articles"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheTag("posts", "profile");
  cacheLife("max");
  const [site, listed, indexed] = await Promise.all([
    getSiteUrl(),
    getPublishedPosts(),
    // Feed posts leave out noindex ones, which shouldn't be in a sitemap.
    getFeedPosts(1000),
  ]);
  const newest = indexed[0]?.publishedAt;
  return [
    ...PAGES.map((path) => ({
      url: `${site}${path}`,
      ...(path === "/articles" && newest
        ? { lastModified: new Date(newest) }
        : {}),
    })),
    ...indexed.map((p) => ({
      url: `${site}/articles/${p.slug}`,
      lastModified: new Date(p.updatedAt ?? p.publishedAt),
    })),
    ...topicsOf(listed).map((t) => ({
      url: `${site}/articles/tags/${t.slug}`,
    })),
    ...seriesOf(listed).map((s) => ({ url: `${site}/articles/series/${s}` })),
  ];
}
