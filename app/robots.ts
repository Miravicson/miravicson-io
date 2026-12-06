import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getSiteUrl } from "@/lib/content";

export default async function robots(): Promise<MetadataRoute.Robots> {
  "use cache";
  cacheTag("profile");
  cacheLife("max");
  const site = await getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/auth/", "/protected"],
    },
    sitemap: `${site}/sitemap.xml`,
  };
}
