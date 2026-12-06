import type { Metadata } from "next";

/**
 * The feed links for <head>. Metadata merges shallowly, so a page that sets
 * its own `alternates` (e.g. a canonical URL) must include these again.
 */
export const FEED_LINKS: NonNullable<Metadata["alternates"]>["types"] = {
  "application/rss+xml": [{ url: "/feed.xml", title: "Articles (RSS)" }],
  "application/feed+json": [
    { url: "/feed.json", title: "Articles (JSON Feed)" },
  ],
};
