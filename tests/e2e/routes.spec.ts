/**
 * HTTP-level checks (the old curl smoke tests): status codes, 404s, the slug
 * redirect, feeds, sitemap and robots.
 */
import { expect, test } from "@playwright/test";
import { BASE_URL } from "./support/env.mts";
import { FX } from "./support/fixtures.mts";
import { get } from "./support/helpers";

const OK = [
  "/",
  "/about",
  "/articles",
  "/projects",
  "/work",
  "/resume",
  `/articles/${FX.part1}`,
  `/articles/tags/${FX.topicA.slug}`,
  `/articles/series/${FX.series.slug}`,
  "/auth/login",
];
const MISSING = [
  "/no-such-page",
  "/articles/no-such-post",
  "/articles/tags/no-such-topic",
  "/articles/series/no-such-series",
  "/projects/nope/deeper",
];

for (const path of OK) {
  test(`${path} is 200`, async () => {
    expect((await get(path)).status).toBe(200);
  });
}
for (const path of MISSING) {
  test(`${path} is a real 404`, async () => {
    const res = await get(path);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("noindex");
  });
}

test("an old slug 308s to the post's current slug", async () => {
  const res = await get(`/articles/${FX.oldSlug}`);
  expect(res.status).toBe(308);
  expect(res.headers.get("location")).toMatch(
    new RegExp(`/articles/${FX.part1}$`)
  );
});

test("signed out, /admin redirects to the login page", async () => {
  const res = await get("/admin");
  expect([302, 303, 307]).toContain(res.status);
  expect(res.headers.get("location")).toContain("/auth/login?next=%2Fadmin");
});

test("RSS feed: well-formed XML with the posts", async ({ page }) => {
  const res = await get("/feed.xml");
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toMatch(/xml/);
  const xml = await res.text();
  await page.goto(`${BASE_URL}/robots.txt`);
  const parsed = await page.evaluate((x) => {
    const doc = new DOMParser().parseFromString(x, "application/xml");
    return {
      error: doc.querySelector("parsererror")?.textContent ?? null,
      links: [...doc.querySelectorAll("item > link")].map((l) => l.textContent),
      html: [...doc.querySelectorAll("item")].map(
        (i) =>
          [...i.children].find((c) => c.localName === "encoded")?.textContent ??
          ""
      ),
    };
  }, xml);
  expect(parsed.error).toBeNull();
  expect(parsed.links.some((l) => l?.endsWith(`/articles/${FX.part1}`))).toBe(
    true
  );
  for (const body of parsed.html) expect(body).not.toMatch(/<x-|media:/);
});

test("JSON Feed: valid, with absolute URLs and plain HTML", async () => {
  const res = await get("/feed.json");
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toMatch(/json/);
  const feed = await res.json();
  expect(feed.version).toMatch(/jsonfeed\.org\/version\/1/);
  const item = feed.items.find((i: { url: string }) =>
    i.url.endsWith(`/articles/${FX.part1}`)
  );
  expect(item).toBeTruthy();
  expect(item.url).toMatch(/^https:\/\//);
  expect(item.content_html).toContain('<h2 id="getting-started">');
  expect(item.content_html).not.toMatch(/<x-|media:/);
});

test("sitemap lists pages and live posts; robots points to it", async () => {
  const sitemap = await get("/sitemap.xml");
  expect(sitemap.status).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain(`/articles/${FX.part1}</loc>`);
  expect(xml).toContain(`/articles/tags/${FX.topicA.slug}</loc>`);
  expect(xml).toContain(`/articles/series/${FX.series.slug}</loc>`);
  expect(xml).not.toContain("/admin");
  const robots = await (await get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \/admin/);
  expect(robots).toMatch(/Sitemap: https:\/\/\S+\/sitemap\.xml/);
});
