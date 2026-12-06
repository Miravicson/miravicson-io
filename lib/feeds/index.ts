import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { postHtml } from "@/lib/blog/html";
import { getFeedPosts, getProfile, getSiteUrl } from "@/lib/content";

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const cdata = (s: string) =>
  `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;

/** Everything both feeds need: site details and posts with rendered HTML. */
async function feedData() {
  const [site, profile, posts] = await Promise.all([
    getSiteUrl(),
    getProfile(),
    getFeedPosts(),
  ]);
  const items = await Promise.all(
    posts.map(async (p) => ({
      ...p,
      url: `${site}/articles/${p.slug}`,
      html: await postHtml(p.bodyMd, site),
    }))
  );
  return {
    site,
    title: `${profile.name}: Articles`,
    description:
      profile.seo.summary.description ||
      `Articles by ${profile.name} about technology, work and life.`,
    author: profile.name,
    items,
  };
}

/** RSS 2.0, with the full article in content:encoded. */
export async function rssFeed(): Promise<string> {
  "use cache";
  cacheTag("posts", "profile");
  cacheLife("max");
  const f = await feedData();
  const updated = f.items[0]?.updatedAt ?? f.items[0]?.publishedAt;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${esc(f.title)}</title>
<link>${f.site}/articles</link>
<description>${esc(f.description)}</description>
<language>en</language>
<atom:link href="${f.site}/feed.xml" rel="self" type="application/rss+xml"/>
${updated ? `<lastBuildDate>${new Date(updated).toUTCString()}</lastBuildDate>\n` : ""}${f.items
  .map(
    (p) => `<item>
<title>${esc(p.title)}</title>
<link>${p.url}</link>
<guid isPermaLink="true">${p.url}</guid>
<pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
<dc:creator>${esc(f.author)}</dc:creator>
<description>${esc(p.excerpt)}</description>
${p.tags.map((t) => `<category>${esc(t.name)}</category>`).join("\n")}
<content:encoded>${cdata(p.html)}</content:encoded>
</item>`
  )
  .join("\n")}
</channel>
</rss>
`;
}

/** JSON Feed 1.1 (https://www.jsonfeed.org/version/1.1/). */
export async function jsonFeed(): Promise<string> {
  "use cache";
  cacheTag("posts", "profile");
  cacheLife("max");
  const f = await feedData();
  return JSON.stringify({
    version: "https://jsonfeed.org/version/1.1",
    title: f.title,
    home_page_url: `${f.site}/articles`,
    feed_url: `${f.site}/feed.json`,
    description: f.description,
    language: "en",
    authors: [{ name: f.author, url: f.site }],
    items: f.items.map((p) => ({
      id: p.url,
      url: p.url,
      title: p.title,
      summary: p.excerpt,
      content_html: p.html,
      ...(p.coverUrl ? { image: p.coverUrl } : {}),
      date_published: p.publishedAt,
      ...(p.updatedAt ? { date_modified: p.updatedAt } : {}),
      tags: p.tags.map((t) => t.name),
    })),
  });
}
