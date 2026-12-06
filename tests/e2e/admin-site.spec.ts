/**
 * Admin basics (Phase 3a): access, profile, private details, SEO and social
 * links. Each edit must reach the public site without a rebuild; edited
 * values are put back afterwards.
 */
import { expect, test } from "@playwright/test";
import { USERS } from "./support/env.mts";
import {
  collectErrors,
  html,
  login,
  open,
  section,
  submit,
} from "./support/helpers";

test.describe("access", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("a signed-in non-admin gets a 404 on admin pages", async ({ page }) => {
    await login(page, USERS.plain, "/");
    expect((await page.goto("/admin"))?.status()).toBe(404);
    expect((await page.goto("/admin/profile"))?.status()).toBe(404);
  });

  test("signed out, /admin goes to the login page and back after", async ({
    page,
  }) => {
    await page.goto("/admin/profile");
    await expect(page).toHaveURL(/\/auth\/login\?next=%2Fadmin%2Fprofile/);
    await page.locator("#email").fill(USERS.admin.email);
    await page.locator("#password").fill(USERS.admin.password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((u) => u.pathname === "/admin/profile");
  });
});

test.describe("admin site settings", () => {
  test.describe.configure({ mode: "serial" });
  let errors: string[];

  test.beforeEach(({ page }) => {
    errors = collectErrors(page);
  });
  test.afterEach(() => {
    expect(errors).toEqual([]);
  });

  test("dashboard, noindex", async ({ page }) => {
    const res = await open(page, "/admin");
    expect(res?.status()).toBe(200);
    const main = page.locator("main");
    await expect(
      main.getByRole("heading", { name: "Dashboard" })
    ).toBeVisible();
    await expect(main).toContainText("Signed in as");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    );
  });

  test("profile: designation reaches the home page; bad URL refused", async ({
    page,
  }) => {
    await open(page, "/admin/profile");
    const form = section(page, "Profile").locator("form");
    const designation = form.getByLabel("Designation", { exact: true });
    const original = await designation.inputValue();
    const resume = form.getByLabel("Résumé URL", { exact: true });
    const resumeOriginal = await resume.inputValue();
    const marker = `E2E Designation ${Date.now()}`;
    try {
      await designation.fill(marker);
      expect(await submit(form)).toBe("Profile saved.");
      expect(await html("/")).toContain(marker);

      // Invalid URL: refused, and the typed values stay in the form.
      await resume.fill("not a url");
      await submit(form);
      await expect(form).toContainText("full URL");
      await expect(designation).toHaveValue(marker);
      await open(page, "/admin/profile");
      await expect(resume).toHaveValue(resumeOriginal);
    } finally {
      await open(page, "/admin/profile");
      await designation.fill(original);
      expect(await submit(form)).toBe("Profile saved.");
    }
    expect(await html("/")).not.toContain(marker);
  });

  test("private details round-trip", async ({ page }) => {
    await open(page, "/admin/profile");
    const form = section(page, "Private details").locator("form");
    const phone = form.getByLabel("Phone", { exact: true });
    const original = await phone.inputValue();
    try {
      await phone.fill("+000 e2e");
      expect(await submit(form)).toBe("Private details saved.");
      await open(page, "/admin/profile");
      await expect(phone).toHaveValue("+000 e2e");
    } finally {
      await phone.fill(original);
      await submit(form);
    }
  });

  test("SEO title reaches <title>; other fields kept", async ({ page }) => {
    await open(page, "/admin/seo");
    const form = section(page, "Search and sharing").locator("form");
    const title = form.getByLabel("Page title", { exact: true });
    const keywords = form.getByLabel("Keywords", { exact: true });
    const original = await title.inputValue();
    const keywordsOriginal = await keywords.inputValue();
    try {
      await title.fill("E2E Title");
      expect(await submit(form)).toBe("SEO saved.");
      expect((await html("/")).match(/<title>([^<]*)<\/title>/)?.[1]).toBe(
        "E2E Title"
      );
      await open(page, "/admin/seo");
      await expect(keywords).toHaveValue(keywordsOriginal);
    } finally {
      await open(page, "/admin/seo");
      await title.fill(original);
      expect(await submit(form)).toBe("SEO saved.");
    }
    expect(await html("/")).not.toContain("<title>E2E Title</title>");
  });

  test("social links: add, duplicate refused, delete", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await open(page, "/admin/social-links");
    const form = section(page, "Add a link").locator("form");
    const add = async () => {
      await form.getByLabel("Network", { exact: true }).fill("e2e-net");
      await form.getByLabel("Label", { exact: true }).fill("E2E Net");
      await form
        .getByLabel("URL", { exact: true })
        .fill("https://example.com/e2e");
      await form
        .getByLabel("Icon", { exact: true })
        .fill("iconify:simple-icons:github");
      return submit(form, "Add link");
    };
    expect(await add()).toBe("Link added.");
    expect(await html("/about")).toContain("https://example.com/e2e");
    expect(await add()).toMatch(/already exists/);

    await open(page, "/admin/social-links");
    await section(page, "E2E Net")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page.locator("h2", { hasText: /^E2E Net$/ })).toHaveCount(0);
    await open(page, "/admin/social-links");
    await expect(page.locator("h2", { hasText: /^E2E Net$/ })).toHaveCount(0);
    expect(await html("/about")).not.toContain("https://example.com/e2e");
  });
});
