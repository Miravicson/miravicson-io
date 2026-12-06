/**
 * Admin lists and forms (Phase 3b): projects, experience and skills. Rows
 * the tests create are named E2E…; the fixture project stands in for
 * reordering and toggles, so real content is never moved.
 */
import { expect, type Page, test } from "@playwright/test";
import { db } from "./support/env.mts";
import { FX, fixtureIds } from "./support/fixtures.mts";
import {
  collectErrors,
  html,
  hydrated,
  open,
  row,
  section,
  submit,
} from "./support/helpers";

test.describe.configure({ mode: "serial" });

let errors: string[];
test.beforeEach(({ page }) => {
  errors = collectErrors(page);
  page.on("dialog", (d) => d.accept());
});
test.afterEach(() => expect(errors).toEqual([]));

const projectOrder = async () =>
  (
    (await db.from("projects").select("slug").order("sort_order")).data ?? []
  ).map((p) => p.slug as string);

/** Waits for the list's autosave ("Saving…") to finish. */
async function listSaved(page: Page) {
  await expect(page.locator('main p[role="status"]').first()).not.toHaveText(
    "Saving…"
  );
}

/** Submits the page's main form and waits for the redirect to its edit page. */
async function create(page: Page, button: string, path: RegExp) {
  await page.getByRole("button", { name: button, exact: true }).click();
  await page.waitForURL(path);
  await hydrated(page);
}

test.describe("projects", () => {
  test("reorder with the arrows and by dragging", async ({ page }) => {
    await open(page, "/admin/projects");
    const before = await projectOrder();
    const i = before.indexOf(FX.project);
    const neighbour = before[i - 1];
    await page
      .getByRole("button", { name: "Move E2E Fixture Project up" })
      .click();
    await expect
      .poll(projectOrder)
      .toEqual(before.toSpliced(i - 1, 2, FX.project, neighbour));

    // Drag it back below its neighbour.
    const items = page.locator("ul li[data-id]");
    const fixture = items.filter({ hasText: "E2E Fixture Project" });
    await fixture.dragTo(items.nth(i));
    await listSaved(page);
    await expect.poll(projectOrder).toEqual(before);
  });

  test("the new order shows on /projects", async ({ page }) => {
    await open(page, "/admin/projects");
    const before = await projectOrder();
    const up = page.getByRole("button", {
      name: "Move E2E Fixture Project up",
    });
    const down = page.getByRole("button", {
      name: "Move E2E Fixture Project down",
    });
    const steps = before.indexOf(FX.project);
    try {
      for (let n = 0; n < steps; n++) {
        await up.click();
        await listSaved(page);
      }
      await expect.poll(async () => (await projectOrder())[0]).toBe(FX.project);
      // First of the visible projects on the public page.
      const { data } = await db
        .from("projects")
        .select("title")
        .eq("is_visible", true)
        .neq("slug", FX.project);
      const projects = await html("/projects");
      const at = projects.indexOf("E2E Fixture Project");
      expect(at).toBeGreaterThan(-1);
      for (const p of data ?? []) {
        const other = projects.indexOf(p.title);
        if (other !== -1) expect(at).toBeLessThan(other);
      }
    } finally {
      await open(page, "/admin/projects");
      for (let n = 0; n < steps; n++) {
        await down.click();
        await listSaved(page);
      }
    }
    await expect.poll(projectOrder).toEqual(before);
  });

  test("Featured toggle adds and removes it on the home page", async ({
    page,
  }) => {
    await open(page, "/admin/projects");
    const featured = page
      .locator("li[data-id]", { hasText: "E2E Fixture Project" })
      .getByLabel("Featured");
    expect(await html("/")).not.toContain("E2E Fixture Project");
    await featured.check();
    await listSaved(page);
    await expect.poll(() => html("/")).toContain("E2E Fixture Project");
    await featured.uncheck();
    await listSaved(page);
    await expect.poll(() => html("/")).not.toContain("E2E Fixture Project");
  });

  test("create: validation, media picker, public page, delete", async ({
    page,
  }) => {
    const ids = await fixtureIds();
    await open(page, "/admin/projects/new");
    await page.getByLabel("Title", { exact: true }).fill("E2E Project");
    await page.getByLabel("Slug", { exact: true }).fill("Bad Slug!");
    expect(await submit(page.locator("main form"), "Create project")).toMatch(
      /fix/i
    );
    await expect(page.locator("main form")).toContainText("Lowercase letters");

    await page.getByLabel("Slug", { exact: true }).fill("e2e-project");
    await page
      .getByLabel("Live URL", { exact: true })
      .fill("https://example.com/e2e-project");
    await page.getByLabel("Image", { exact: true }).selectOption(ids.media);
    await create(
      page,
      "Create project",
      /\/admin\/projects\/[0-9a-f-]{36}\?created=1$/
    );
    await expect(page.locator("main")).toContainText("Project created");
    await expect(
      page.locator(`main img[src*="fixture.png"]`).first()
    ).toBeVisible();
    expect(await html("/projects")).toContain("E2E Project");
    const created = await row<{ image_id: string; sort_order: number }>(
      "projects",
      "image_id, sort_order",
      { slug: "e2e-project" }
    );
    expect(created?.image_id).toBe(ids.media);
    const { data: last } = await db
      .from("projects")
      .select("slug")
      .order("sort_order", { ascending: false })
      .limit(1)
      .single();
    expect(last?.slug).toBe("e2e-project");

    // Duplicate slug.
    await open(page, "/admin/projects/new");
    await page.getByLabel("Title", { exact: true }).fill("Dup");
    await page.getByLabel("Slug", { exact: true }).fill("e2e-project");
    await submit(page.locator("main form"), "Create project");
    await expect(page.locator("main form")).toContainText("already used");

    // Delete.
    const id = (await row<{ id: string }>("projects", "id", {
      slug: "e2e-project",
    }))!.id;
    await open(page, `/admin/projects/${id}`);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForURL((u) => u.pathname === "/admin/projects");
    expect(await row("projects", "id", { slug: "e2e-project" })).toBeNull();
    expect(await html("/projects")).not.toContain("E2E Project");
  });

  test("an unknown project id is a 404", async ({ page }) => {
    await page.goto("/admin/projects/00000000-0000-0000-0000-000000000000");
    await expect(page.locator("body")).toContainText("404");
    await expect(page.locator('input[name="title"]')).toHaveCount(0);
  });
});

test.describe("experience", () => {
  test("create a role with a new organisation, highlights, hide, delete", async ({
    page,
  }) => {
    const orgs = async () =>
      (await db.from("organizations").select("id")).data?.length;
    const orgCount = await orgs();
    await open(page, "/admin/experience/new");
    const form = page.locator("main form");
    await page.getByLabel("Job title", { exact: true }).fill("E2E Engineer");
    await page
      .getByLabel("New organisation name", { exact: true })
      .fill("E2E Org");
    await page.getByLabel("Start", { exact: true }).fill("2024-05-01");
    await page.getByLabel("End", { exact: true }).fill("2024-01-01");
    await submit(form, "Create role");
    await expect(form).toContainText("can't be before");

    await page.getByLabel("End", { exact: true }).fill("");
    await page.getByLabel("Summary", { exact: true }).fill("E2E summary text.");
    await create(
      page,
      "Create role",
      /\/admin\/experience\/[0-9a-f-]{36}\?created=1$/
    );
    const rid = page.url().match(/experience\/([0-9a-f-]{36})/)![1];
    expect(await orgs()).toBe(orgCount! + 1);
    const work = await html("/work");
    expect(work).toContain("E2E Engineer");

    // Organisation website → company link on /work.
    const orgForm = section(page, "Organisation").locator("form");
    await orgForm
      .getByLabel("Website", { exact: true })
      .fill("https://example.com/e2e-org");
    expect(await submit(orgForm)).toBe("Organisation saved.");
    expect(await html("/work")).toContain("https://example.com/e2e-org");

    // Highlights: add, edit, delete.
    const highlights = section(page, "Highlights");
    const add = highlights.locator("form").filter({
      has: page.getByRole("button", { name: "Add highlight" }),
    });
    await add.getByLabel("Highlight", { exact: true }).fill("Cut build time");
    await add.getByLabel("Metric", { exact: true }).fill("40% faster");
    expect(await submit(add, "Add highlight")).toBe("Highlight added.");
    const stored = async () =>
      (
        await db
          .from("experience_highlights")
          .select("text_md, metric")
          .eq("experience_id", rid)
      ).data ?? [];
    expect(await stored()).toEqual([
      { text_md: "Cut build time", metric: "40% faster" },
    ]);

    await open(page, `/admin/experience/${rid}`);
    const first = highlights
      .locator("div.rounded-lg")
      .filter({ has: page.getByText("Highlight 1", { exact: true }) })
      .locator("form");
    await first
      .getByLabel("Highlight", { exact: true })
      .fill("Cut build time in half");
    expect(await submit(first)).toBe("Highlight saved.");
    expect((await stored())[0]?.text_md).toBe("Cut build time in half");
    await first.getByRole("button", { name: "Delete" }).click();
    await expect.poll(async () => (await stored()).length).toBe(0);

    // Hide it from the list → gone from /work.
    await open(page, "/admin/experience");
    await page.locator(`li[data-id="${rid}"]`).getByLabel("Visible").uncheck();
    await listSaved(page);
    await expect.poll(() => html("/work")).not.toContain("E2E Engineer");

    // Delete the role: its now-unused organisation goes too.
    await open(page, `/admin/experience/${rid}`);
    await section(page, "Role").getByRole("button", { name: "Delete" }).click();
    await page.waitForURL((u) => u.pathname === "/admin/experience");
    expect(await row("experiences", "id", { id: rid })).toBeNull();
    expect(await orgs()).toBe(orgCount);
  });
});

test.describe("skills", () => {
  test("create with icon search, aliases, tech stack toggle, delete", async ({
    page,
  }) => {
    await open(page, "/admin/skills/new");
    await page.getByLabel("Name", { exact: true }).fill("E2E Skill");
    await page.getByLabel("Slug", { exact: true }).fill("e2e-skill");
    await page
      .getByLabel("Aliases", { exact: true })
      .fill("e2e, testing , e2e");

    // Icon search shows matches for the whole query.
    await page.locator('input[type="search"]').fill("postgres");
    const results = page.locator('button[title^="iconify:"]');
    await expect(results.first()).toHaveAttribute("title", /:postgresql$/);
    for (const title of await results.evaluateAll((bs) =>
      bs.map((b) => b.getAttribute("title"))
    )) {
      expect(title).toContain("postgres");
    }
    await page
      .locator('button[title="iconify:simple-icons:postgresql"]')
      .click();
    await expect(page.locator('input[name="icon"]')).toHaveValue(
      "iconify:simple-icons:postgresql"
    );
    await create(
      page,
      "Create skill",
      /\/admin\/skills\/[0-9a-f-]{36}\?created=1$/
    );

    const sk = await row<{ id: string; aliases: string[] }>(
      "skills",
      "id, aliases",
      {
        slug: "e2e-skill",
      }
    );
    expect(sk?.aliases).toEqual(["e2e", "testing"]);
    expect(await html("/about")).toContain("E2E Skill");

    // An invalid icon ref is refused. (Next keeps the /new page hidden in
    // the DOM after the redirect, so only look at visible elements.)
    const form = page.locator("main form").filter({ visible: true }).first();
    await form.locator('input[name="icon"]').fill("not-an-icon");
    await submit(form);
    await expect(form).toContainText("Pick an icon");

    // Tech stack toggle off → gone from /about.
    await open(page, "/admin/skills");
    await page
      .locator(`li[data-id="${sk!.id}"]`)
      .getByLabel("Tech stack")
      .uncheck();
    await listSaved(page);
    await expect.poll(() => html("/about")).not.toContain("E2E Skill");

    await open(page, `/admin/skills/${sk!.id}`);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForURL((u) => u.pathname === "/admin/skills");
    expect(await row("skills", "id", { slug: "e2e-skill" })).toBeNull();
  });
});
