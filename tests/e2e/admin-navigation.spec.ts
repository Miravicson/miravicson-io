/**
 * Admin navigation: pages visited in the last 30s come from the client cache
 * (staleTimes.dynamic), a save clears it, a slow page shows the skeleton,
 * and after logout Back shows no admin content.
 */
import { expect, type Page, test } from "@playwright/test";
import { USERS } from "./support/env.mts";
import { fixtureIds } from "./support/fixtures.mts";
import { collectErrors, hydrated, login, submit } from "./support/helpers";

// Its own user: logging out ends every session of that user, which would
// sign the shared admin login out for the suites after this one.
test.use({ storageState: { cookies: [], origins: [] } });

/** Paths of the RSC (client navigation) requests made while `fn` runs. */
async function rscRequests(page: Page, fn: () => Promise<void>) {
  const paths: string[] = [];
  const onRequest = (r: {
    url(): string;
    headers(): Record<string, string>;
  }) => {
    if (r.headers().rsc === "1" || /[?&]_rsc=/.test(r.url()))
      paths.push(new URL(r.url()).pathname);
  };
  page.on("request", onRequest);
  await fn();
  await page.waitForTimeout(800);
  page.off("request", onRequest);
  return paths;
}

async function go(page: Page, link: string) {
  await page
    .locator('nav[aria-label="Admin"]')
    .getByRole("link", { name: link, exact: true })
    .click();
  await expect(page.locator("main h1").filter({ visible: true })).toHaveText(
    link
  );
}

test("client cache, save invalidation, skeleton, logout", async ({ page }) => {
  const errors = collectErrors(page);
  const { skills } = await fixtureIds();
  await login(page, USERS.logout, "/admin");
  await expect(
    page.getByRole("heading", { level: 1, name: "Dashboard" })
  ).toBeVisible();
  await page.waitForTimeout(1500); // let prefetches settle

  // Revisiting within 30s makes no request.
  const first = await rscRequests(page, () => go(page, "Skills"));
  expect(first).toContain("/admin/skills");
  await go(page, "Projects");
  const again = await rscRequests(page, () => go(page, "Skills"));
  expect(again).not.toContain("/admin/skills");

  // A save clears the cache: the list shows the new name straight away.
  const rename = async (name: string) => {
    await page
      .locator(`main a[href="/admin/skills/${skills[1]}"]`)
      .filter({ visible: true })
      .click();
    const form = page.locator("main form").filter({ visible: true }).first();
    await expect(form.getByLabel("Name", { exact: true })).toBeVisible();
    await hydrated(page);
    await form.getByLabel("Name", { exact: true }).fill(name);
    expect(await submit(form)).toBe("Skill saved.");
  };
  await rename("E2E Skill B CacheTest");
  await go(page, "Skills");
  await expect(page.locator("main").filter({ visible: true })).toContainText(
    "E2E Skill B CacheTest"
  );
  await rename("E2E Skill B");

  // A slow page: the shimmer skeleton shows, then the page replaces it.
  // Only the navigation is slowed; the link's prefetch (which carries the
  // loading shell) finishes first, as it would on a real visit.
  const isCv = (url: URL) => url.pathname === "/admin/cv";
  await page.route(isCv, async (route) => {
    if (!route.request().headers()["next-router-prefetch"]) {
      await new Promise((r) => setTimeout(r, 3000));
    }
    await route.continue();
  });
  const cvLink = page
    .locator('nav[aria-label="Admin"]')
    .getByRole("link", { name: "CV sections" });
  await cvLink.hover();
  await page.waitForTimeout(1000);
  await cvLink.click();
  const skeleton = page
    .locator('main [role="status"]')
    .filter({ has: page.locator('[class*="animate-shimmer"]') });
  await expect(skeleton).toBeVisible();
  await page.waitForTimeout(500); // past the fade-in delay
  expect(
    await skeleton.locator('[class*="animate-shimmer"]').count()
  ).toBeGreaterThanOrEqual(8);
  expect(await skeleton.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
  await expect(page.locator("main h1").filter({ visible: true })).toHaveText(
    "CV sections",
    { timeout: 30_000 }
  );
  await expect(page.locator("main").getByText("Loading…")).toHaveCount(0);
  await page.unroute(isCv);

  expect(errors).toEqual([]);

  // Logout drops cached admin pages: Back doesn't show them.
  // (The hidden admin page then prefetches its links again; the proxy sends
  // them to the login page, which 404s a segment prefetch. Only console
  // noise, so those are allowed from here on.)
  errors.length = 0;
  await page.getByRole("button", { name: "Logout" }).click();
  await page.waitForURL((u) => u.pathname === "/auth/login");
  await page.waitForTimeout(1500);
  await page.goBack();
  await page.waitForTimeout(3000);
  const visibleH1 = await page.evaluate(
    () =>
      [...document.querySelectorAll("main h1")].find((h) => h.checkVisibility())
        ?.textContent ?? null
  );
  expect(visibleH1).not.toBe("CV sections");
  expect(errors.filter((e) => !/Failed to load resource.*404/.test(e))).toEqual(
    []
  );
});
