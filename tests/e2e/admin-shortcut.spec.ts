/**
 * The floating "Admin" button on the public site: shown only to a signed-in
 * admin, and it opens the admin.
 */
import { expect, type Page, test } from "@playwright/test";
import { USERS } from "./support/env.mts";
import { FX } from "./support/fixtures.mts";
import { hydrated, login } from "./support/helpers";

const shortcut = (page: Page) =>
  page.getByRole("link", { name: "Open the admin" });

/** The button appears after the session check; give it time to (not) show. */
async function settle(page: Page) {
  await hydrated(page);
  await page.waitForTimeout(1000);
}

test.describe("signed-in admin", () => {
  for (const path of ["/", `/articles/${FX.part1}`, "/no-such-page"]) {
    test(`shows on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(shortcut(page)).toBeVisible();
    });
  }

  test("opens the admin dashboard", async ({ page }) => {
    await page.goto("/about");
    await shortcut(page).click();
    await page.waitForURL((u) => u.pathname === "/admin");
    await expect(
      page.getByRole("heading", { level: 1, name: "Dashboard" })
    ).toBeVisible();
    // Not part of the admin itself.
    await expect(shortcut(page)).toHaveCount(0);
  });
});

test.describe("everyone else", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("visitors don't see it", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await expect(shortcut(page)).toHaveCount(0);
  });

  test("signed-in non-admins don't see it", async ({ page }) => {
    await login(page, USERS.plain, "/");
    await settle(page);
    await expect(shortcut(page)).toHaveCount(0);
  });

  test("it isn't in the prerendered HTML", async ({ request }) => {
    expect(await (await request.get("/")).text()).not.toContain(
      "Open the admin"
    );
  });
});
