/**
 * Fixture rows for the browser tests, all named or slugged `e2e-…` / `E2E …`
 * so they can't be confused with real content and are easy to remove.
 *
 *   node tests/e2e/support/fixtures-cli.mts seed    (before the test build)
 *   node tests/e2e/support/fixtures-cli.mts clean   (after the run)
 *
 * Seeding happens before `next build`, because public pages are prerendered
 * from the database and a direct insert doesn't refresh their cache.
 * Cleaning removes every `e2e` row, including ones a failed test left behind.
 */
import { readFileSync } from "node:fs";
import { analyzeMarkdown } from "../../../lib/blog/analyze.ts";
import { db, ROOT } from "./env.mts";

/** Stable names the tests look up. */
export const FX = {
  image: { alt: "E2E fixture image", path: "e2e/fixture.png" },
  topicA: { slug: "e2e-topic-a", name: "E2E Topic A" },
  topicB: { slug: "e2e-topic-b", name: "E2E Topic B" },
  domain: { slug: "e2e-domain", name: "E2E Domain" },
  category: { slug: "e2e-category", name: "E2E Category" },
  series: { slug: "e2e-series", title: "E2E Series" },
  part1: "e2e-fx-part-1",
  part2: "e2e-fx-part-2",
  other: "e2e-fx-other",
  oldSlug: "e2e-fx-old",
  /** A word only the first fixture post contains. */
  searchWord: "zebracornish",
  skills: ["e2e-skill-a", "e2e-skill-b", "e2e-skill-c", "e2e-skill-d"],
  org: "E2E Fixture Org",
  role: "E2E Fixture Role",
  project: "e2e-fx-project",
} as const;

const ROLE_SUMMARY =
  "Reduced transaction costs by 70%. Led backend work on the payments API. Shipped v2.5 on time.";

const paragraphs = (n: number) =>
  Array.from(
    { length: n },
    (_, i) => `Paragraph ${i + 1} of filler text, so the page has some length.`
  ).join("\n\n");

const POSTS = [
  {
    slug: FX.part1,
    title: "E2E Fixture Part One",
    days: 3,
    featured: true,
    series_order: 1,
    topics: [FX.topicA.slug, FX.topicB.slug],
    body: `First fixture post, about the ${FX.searchWord}.\n\n## Getting started\n\n${paragraphs(6)}\n\n## In the middle\n\n${paragraphs(6)}\n\n## Wrapping up\n\n${paragraphs(6)}\n`,
  },
  {
    slug: FX.part2,
    title: "E2E Fixture Part Two",
    days: 2,
    featured: false,
    series_order: 2,
    topics: [FX.topicA.slug],
    body: "Second fixture post, part two of the series.\n",
  },
  {
    slug: FX.other,
    title: "E2E Fixture Other",
    days: 1,
    featured: false,
    series_order: null,
    topics: [FX.topicB.slug],
    body: "A fixture post outside the series.\n",
  },
] as const;

async function must<T>(
  p: PromiseLike<{ data: T; error: { message: string } | null }>
): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

export async function seed() {
  await clean();

  const png = readFileSync(`${ROOT}tests/e2e/files/E2E_test-image.png`);
  const upload = await db.storage
    .from("media")
    .upload(FX.image.path, png, { contentType: "image/png", upsert: true });
  if (upload.error) throw upload.error;
  const [media] = await must(
    db
      .from("media")
      .insert({
        provider: "supabase",
        bucket: "media",
        path: FX.image.path,
        alt: FX.image.alt,
        mime: "image/png",
        size_bytes: png.length,
        width: 120,
        height: 80,
      })
      .select("id")
  );

  const tags = await must(
    db
      .from("tags")
      .insert([
        {
          ...FX.topicA,
          group: "topic",
          description: "Fixture topic for the e2e tests.",
        },
        { ...FX.topicB, group: "topic" },
        { ...FX.domain, group: "domain" },
        { ...FX.category, group: "category" },
      ])
      .select("id, slug")
  );
  const tagId = (slug: string) => tags.find((t) => t.slug === slug)?.id;

  const [series] = await must(
    db
      .from("series")
      .insert({ ...FX.series, description_md: "A **fixture** series." })
      .select("id")
  );

  for (const p of POSTS) {
    const facts = analyzeMarkdown(p.body);
    const [row] = await must(
      db
        .from("posts")
        .insert({
          slug: p.slug,
          title: p.title,
          body_md: p.body,
          excerpt: facts.excerpt,
          word_count: facts.wordCount,
          reading_time_min: facts.readingTimeMin,
          status: "published",
          published_at: new Date(
            Date.now() - p.days * 86_400_000
          ).toISOString(),
          is_featured: p.featured,
          featured_rank: p.featured ? 0 : null,
          series_id: p.series_order ? series.id : null,
          series_order: p.series_order,
          cover_id: p.slug === FX.part1 ? media.id : null,
        })
        .select("id")
    );
    await must(
      db.from("post_tags").insert(
        p.topics.map((slug, i) => ({
          post_id: row.id,
          tag_id: tagId(slug),
          sort_order: i,
        }))
      )
    );
    if (p.slug === FX.part1) {
      await must(
        db
          .from("post_slug_redirects")
          .insert({ old_slug: FX.oldSlug, post_id: row.id })
      );
    }
  }

  await must(
    db.from("skills").insert(
      FX.skills.map((slug, i) => ({
        slug,
        name: `E2E Skill ${String.fromCharCode(65 + i)}`,
        show_in_tech_stack: false,
        sort_order: 900 + i,
      }))
    )
  );

  const [org] = await must(
    db.from("organizations").insert({ name: FX.org }).select("id")
  );
  await must(
    db.from("experiences").insert({
      organization_id: org.id,
      title: FX.role,
      start_date: "2020-01-01",
      summary_md: ROLE_SUMMARY,
      is_visible: false,
      sort_order: 900,
    })
  );

  await must(
    db.from("projects").insert({
      slug: FX.project,
      title: "E2E Fixture Project",
      summary_md: "A fixture project.",
      // The home page only shows featured projects that have a cover.
      cover_image_id: media.id,
      is_visible: true,
      sort_order: 900,
    })
  );
}

/** Removes every e2e row and file. Safe to run any number of times. */
export async function clean() {
  const like = (table: string, column: string, pattern: string) =>
    must(db.from(table).delete().ilike(column, pattern));

  // Children first where a foreign key restricts deletes.
  await like("posts", "slug", "e2e-%");
  await like("series", "slug", "e2e-%");
  await like("tags", "slug", "e2e-%");
  await like("skills", "slug", "e2e-%");
  await like("projects", "slug", "e2e-%");
  await like("experiences", "title", "E2E%");
  await like("organizations", "name", "E2E%");
  await like("education", "institution", "E2E%");
  await like("languages", "language", "E2E%");
  await like("certifications", "name", "E2E%");
  await like("social_links", "network", "e2e%");

  const media = await must(
    db.from("media").select("id, path").ilike("alt", "E2E%")
  );
  const paths = media.map((m) => m.path).filter((p): p is string => !!p);
  if (paths.length) await db.storage.from("media").remove(paths);
  await db.storage.from("media").remove([FX.image.path]);
  await like("media", "alt", "E2E%");
}

/** Rows the tests look up by name. */
export async function fixtureIds() {
  const one = async (table: string, column: string, value: string) =>
    (
      await must(
        db.from(table).select("id").eq(column, value).limit(1).single()
      )
    ).id as string;
  const skills = await must(
    db
      .from("skills")
      .select("id, slug")
      .in("slug", [...FX.skills])
      .order("slug")
  );
  return {
    media: await one("media", "alt", FX.image.alt),
    role: await one("experiences", "title", FX.role),
    part1: await one("posts", "slug", FX.part1),
    other: await one("posts", "slug", FX.other),
    project: await one("projects", "slug", FX.project),
    topicA: await one("tags", "slug", FX.topicA.slug),
    domain: await one("tags", "slug", FX.domain.slug),
    category: await one("tags", "slug", FX.category.slug),
    skills: skills.map((s) => s.id as string),
  };
}
