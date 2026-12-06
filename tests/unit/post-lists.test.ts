import { describe, expect, it } from "vitest";
import {
  featuredPosts,
  neighbours,
  postsInSeries,
  postsWithTopic,
  relatedPosts,
  seriesOf,
  topicsOf,
} from "@/lib/content/post-lists";
import type { PostSummary } from "@/lib/content/types";

const topic = (slug: string) => ({ slug, name: slug.toUpperCase() });

function post(slug: string, over: Partial<PostSummary> = {}): PostSummary {
  return {
    slug,
    title: slug,
    subtitle: null,
    excerpt: "",
    publishedAt: "2026-01-01T00:00:00.000Z",
    readingTimeMin: 1,
    coverUrl: null,
    tags: [],
    isFeatured: false,
    featuredRank: null,
    series: null,
    ...over,
  } as PostSummary;
}

// Newest first, like getPublishedPosts.
const posts = [
  post("d", { publishedAt: "2026-04-01", tags: [topic("go"), topic("db")] }),
  post("c", {
    publishedAt: "2026-03-01",
    tags: [topic("db")],
    isFeatured: true,
    series: { slug: "s", title: "S", order: 2 },
  }),
  post("b", {
    publishedAt: "2026-02-01",
    tags: [topic("go"), topic("db")],
    isFeatured: true,
    featuredRank: 1,
    series: { slug: "s", title: "S", order: 1 },
  }),
  post("a", { publishedAt: "2026-01-01" }),
];

describe("post lists", () => {
  it("featured: by rank, unranked after, newest first", () => {
    expect(featuredPosts(posts).map((p) => p.slug)).toEqual(["b", "c"]);
  });

  it("topics: counts, most used first, then by name", () => {
    expect(topicsOf(posts)).toEqual([
      { slug: "db", name: "DB", count: 3 },
      { slug: "go", name: "GO", count: 2 },
    ]);
  });

  it("posts with a topic", () => {
    expect(postsWithTopic(posts, "go").map((p) => p.slug)).toEqual(["d", "b"]);
  });

  it("series: parts in order, and the series that have posts", () => {
    expect(postsInSeries(posts, "s").map((p) => p.slug)).toEqual(["b", "c"]);
    expect(seriesOf(posts)).toEqual(["s"]);
  });

  it("neighbours: newer and older, null at the ends or when unknown", () => {
    expect(neighbours(posts, "c")).toMatchObject({
      newer: { slug: "d" },
      older: { slug: "b" },
    });
    expect(neighbours(posts, "d").newer).toBeNull();
    expect(neighbours(posts, "a").older).toBeNull();
    expect(neighbours(posts, "zzz")).toEqual({ newer: null, older: null });
  });

  it("related: most shared topics, then newest; never itself", () => {
    expect(relatedPosts(posts, posts[2]).map((p) => p.slug)).toEqual([
      "d",
      "c",
      "a",
    ]);
    expect(relatedPosts(posts, posts[2], 1).map((p) => p.slug)).toEqual(["d"]);
  });
});
