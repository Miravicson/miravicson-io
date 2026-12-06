/**
 * Public blog (Phase 4c): the articles page, search, a post in a series
 * (TOC, neighbours, related, JSON-LD, share cards), topic and series pages.
 * Uses the fixture posts, so assertions don't depend on real content.
 */
import { expect, test } from "@playwright/test";
import { BASE_URL, db } from "./support/env.mts";
import { FX } from "./support/fixtures.mts";
import { collectErrors } from "./support/helpers";

test.use({ storageState: { cookies: [], origins: [] } });

let errors: string[];
test.beforeEach(({ page }) => {
  errors = collectErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

test("articles page: featured, year groups, topic chips, feed links", async ({
  page,
}) => {
  await page.goto("/articles");
  const featured = page.locator('section[aria-labelledby="featured"]');
  await expect(
    featured.locator(`a[href="/articles/${FX.part1}"]`).first()
  ).toBeVisible();
  // A featured post isn't repeated in the year groups below.
  const cards = page.locator(`a.group[href="/articles/${FX.part1}"]`);
  expect(await cards.count()).toBe(
    await featured.locator(`a.group[href="/articles/${FX.part1}"]`).count()
  );
  await expect(
    page.locator(`a.group[href="/articles/${FX.part2}"]`)
  ).toHaveCount(1);
  expect(
    (await page.locator("h1").allTextContents()).filter((t) =>
      /^\d{4}$/.test(t)
    ).length
  ).toBeGreaterThan(0);
  await expect(
    page.locator(`a[href="/articles/tags/${FX.topicA.slug}"]`).first()
  ).toBeVisible();
  await expect(
    page.locator('link[type="application/rss+xml"]')
  ).toHaveAttribute("href", /\/feed\.xml$/);
  await expect(
    page.locator('link[type="application/feed+json"]')
  ).toHaveAttribute("href", /\/feed\.json$/);
});

test("search: the form, phrases and exclusions, no matches", async ({
  page,
}) => {
  await page.goto("/articles");
  await page.locator('search form input[name="q"]').fill(FX.searchWord);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/articles?q=${FX.searchWord}`);
  const results = page.locator('[aria-live="polite"]');
  await expect(results.locator("p").first()).toHaveText(/1 article matches/);
  expect(
    await results
      .locator("a.group")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")))
  ).toEqual([`/articles/${FX.part1}`]);

  // A phrase, and a word that excludes a post.
  const hits = () =>
    results
      .locator("a.group")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")).sort());
  await page.goto(`/articles?q=${encodeURIComponent('"fixture post"')}`);
  expect(await hits()).toEqual([
    `/articles/${FX.other}`,
    `/articles/${FX.part1}`,
    `/articles/${FX.part2}`,
  ]);
  await page.goto(
    `/articles?q=${encodeURIComponent('"fixture post" -outside')}`
  );
  expect(await hits()).toEqual([
    `/articles/${FX.part1}`,
    `/articles/${FX.part2}`,
  ]);
  await page.goto("/articles?q=zzqqxx");
  await expect(results.locator("p").first()).toContainText("No articles match");
});

test("post page: series, TOC, neighbours, related, topics, metadata", async ({
  page,
}) => {
  const live =
    (await db.from("posts").select("slug").eq("status", "published")).data ??
    [];
  await page.goto(`/articles/${FX.part1}`);
  const series = page.locator('nav[aria-label="Series"]');
  await expect(series).toContainText(`Part 1 of 2 in ${FX.series.title}`);
  await expect(series.locator('[aria-current="page"]')).toHaveCount(1);

  const toc = page.locator("details a[href^='#']");
  await expect(toc).toHaveCount(3);
  for (const href of await toc.evaluateAll((as) =>
    as.map((a) => a.getAttribute("href")!)
  )) {
    await expect(page.locator(href)).toHaveCount(1);
  }
  await expect(
    page.locator('nav[aria-label="More articles"] a').first()
  ).toBeVisible();
  await expect(
    page.locator('section[aria-labelledby="related"] a.group')
  ).toHaveCount(Math.min(3, live.length - 1));
  expect(
    await page.locator('aside a[href^="/articles/tags/"]').allTextContents()
  ).toEqual(expect.arrayContaining([FX.topicA.name, FX.topicB.name]));
  await expect(page.locator("aside p").first()).toContainText("min read");

  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!
  );
  expect(ld).toMatchObject({
    "@type": "BlogPosting",
    headline: "E2E Fixture Part One",
  });
  expect(ld.datePublished).toBeTruthy();
  expect(ld.author?.name).toBeTruthy();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    new RegExp(`/articles/${FX.part1}$`)
  );
  const og = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  expect(og).toMatch(/opengraph-image/);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    /twitter-image/
  );

  // The generated share card: a 1200×630 PNG.
  const card = await fetch(og!.replace(/^https?:\/\/[^/]+/, BASE_URL));
  expect(card.status).toBe(200);
  expect(card.headers.get("content-type")).toBe("image/png");
  const png = Buffer.from(await card.arrayBuffer());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);

  // A TOC link jumps to its heading.
  await toc.first().click();
  await expect
    .poll(() => page.evaluate(() => location.hash.length))
    .toBeGreaterThan(1);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test("topic page: name, description, its posts, active chip", async ({
  page,
}) => {
  await page.goto(`/articles/tags/${FX.topicA.slug}`);
  await expect(page.locator("h1").last()).toHaveText(FX.topicA.name);
  await expect(page.locator("body")).toContainText(
    "Fixture topic for the e2e tests."
  );
  await expect(page.locator("a.group")).toHaveCount(2);
  await expect(page.locator('a[aria-current="page"]')).toContainText(
    FX.topicA.name
  );
});

test("series page: title, parts in order, Markdown description", async ({
  page,
}) => {
  await page.goto(`/articles/series/${FX.series.slug}`);
  await expect(page.locator("h1").last()).toHaveText(FX.series.title);
  expect(await page.locator("ol li a").allTextContents()).toEqual([
    "E2E Fixture Part One",
    "E2E Fixture Part Two",
  ]);
  await expect(page.locator("strong", { hasText: "fixture" })).toBeVisible();
});
