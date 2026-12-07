/**
 * Media library (Phase 3c): browser upload straight to Storage, checks before
 * upload, the detail page, the in-use guard, and delete (row and file).
 */
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { db, ROOT, SUPABASE_URL } from "./support/env.mts";
import { fixtureIds } from "./support/fixtures.mts";
import {
  collectErrors,
  html,
  open,
  row,
  section,
  submit,
} from "./support/helpers";

test.describe.configure({ mode: "serial" });

const FILES = `${ROOT}tests/e2e/files`;
type Media = {
  id: string;
  path: string;
  provider: string;
  bucket: string;
  mime: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
};
const mediaCount = async () =>
  (await db.from("media").select("id")).data?.length ?? 0;
const publicUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/media/${path}`;

let errors: string[];
test.beforeEach(({ page }) => {
  // A deleted file 400s/404s when a stale <img> asks for it.
  errors = collectErrors(page, [/Failed to load resource.*(400|404)/]);
  page.on("dialog", (d) => d.accept());
});
test.afterEach(() => expect(errors).toEqual([]));

let img: Media;
let pdf: Media;

test("upload: checks first, then PNG and PDF to Storage", async ({ page }) => {
  const before = await mediaCount();
  await open(page, "/admin/media");
  const grid = page.locator("main ul.grid > li");
  await expect(grid).toHaveCount(before);

  // Refused in the browser: wrong type, too large. No upload button.
  const input = page.locator('input[type="file"]');
  await input.setInputFiles([
    {
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: readFileSync(`${FILES}/notes.txt`),
    },
    {
      name: "huge.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(21 * 1024 * 1024),
    },
  ]);
  const main = page.locator("main");
  await expect(main).toContainText("Unsupported type");
  await expect(main).toContainText("Too large");
  await expect(page.getByRole("button", { name: /^Upload \d/ })).toHaveCount(0);
  for (let i = 0; i < 2; i++)
    await page.locator('button[aria-label^="Remove "]').first().click();

  // Alt text is pre-filled from the file name; an empty one blocks that file.
  await input.setInputFiles([
    `${FILES}/E2E_test-image.png`,
    `${FILES}/e2e-doc.pdf`,
  ]);
  const pngAlt = page.getByLabel("Alt text for E2E_test-image.png");
  const pdfAlt = page.getByLabel("Alt text for e2e-doc.pdf");
  await expect(pngAlt).toHaveValue("E2E test image");
  await expect(pdfAlt).toHaveValue("E2e doc");
  await pdfAlt.fill("");
  await pngAlt.fill("E2E gradient image");
  await page.getByRole("button", { name: "Upload 2 files" }).click();
  await expect(main).toContainText("Uploaded.");
  await expect(main).toContainText("Add alt text first");
  await pdfAlt.fill("E2E PDF document");
  await page.getByRole("button", { name: "Upload 1 file" }).click();
  await expect(main.getByText("Uploaded.")).toHaveCount(2);

  // Rows use the type and size Storage reports, and the image's dimensions.
  await expect.poll(mediaCount).toBe(before + 2);
  img = (await row<Media>("media", "*", { alt: "E2E gradient image" }))!;
  pdf = (await row<Media>("media", "*", { alt: "E2E PDF document" }))!;
  expect(img).toMatchObject({
    provider: "supabase",
    bucket: "media",
    mime: "image/png",
    size_bytes: 20178,
    width: 120,
    height: 80,
  });
  expect(img.path).toMatch(
    /^library\/\d{4}\/\d{2}\/[0-9a-f]{8}-e2e-test-image\.png$/
  );
  expect(pdf).toMatchObject({ mime: "application/pdf", width: null });
  expect(pdf.path).toMatch(/\.pdf$/);
  expect((await fetch(publicUrl(img.path))).status).toBe(200);
  await expect(grid).toHaveCount(before + 2);
});

test("detail page: facts and caption", async ({ page }) => {
  await open(page, `/admin/media/${img.id}`);
  const main = page.locator("main");
  await expect(main).toContainText("120 × 80");
  await expect(main).toContainText("20 KB");
  await expect(main).toContainText("Not used anywhere");
  const form = page
    .locator("main form")
    .filter({ has: page.locator('textarea[name="caption"]') });
  await form.locator('textarea[name="caption"]').fill("A test caption");
  expect(await submit(form)).toMatch(/Saved\./);
  expect(
    (await row<{ caption: string }>("media", "caption", { id: img.id }))
      ?.caption
  ).toBe("A test caption");
});

test("in use: shown on the public page, listed, can't be deleted", async ({
  page,
}) => {
  const { project } = await fixtureIds();
  await open(page, `/admin/projects/${project}`);
  const form = page.locator("main form").first();
  await form.locator('select[name="image_id"]').selectOption(img.id);
  expect(await submit(form)).toBe("Project saved.");
  expect(
    (await row<{ image_id: string }>("projects", "image_id", { id: project }))
      ?.image_id
  ).toBe(img.id);
  expect(await html("/projects")).toContain(img.path.split("/").pop());

  await open(page, `/admin/media/${img.id}`);
  await expect(page.locator("main")).toContainText(
    "Project “E2E Fixture Project” (image)"
  );
  await expect(
    page.locator(`main a[href="/admin/projects/${project}"]`)
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete" })).toBeDisabled();
  await open(page, "/admin/media");
  await expect(page.locator(`a[href="/admin/media/${img.id}"]`)).toContainText(
    "Used in 1 place"
  );

  // Put the project back through the form (so its page cache refreshes).
  await open(page, `/admin/projects/${project}`);
  await form.locator('select[name="image_id"]').selectOption("");
  expect(await submit(form)).toBe("Project saved.");
});

test("profile picture: the upload reaches /about, then restored", async ({
  page,
}) => {
  const original =
    (await row<{ avatar_id: string | null }>("profile", "avatar_id", {}))
      ?.avatar_id ?? "";
  const form = section(page, "Profile").locator("form");
  await open(page, "/admin/profile");
  await form.locator('select[name="avatar_id"]').selectOption(img.id);
  expect(await submit(form)).toBe("Profile saved.");
  expect(await html("/about")).toContain(img.path.split("/").pop());
  await open(page, "/admin/profile");
  await form.locator('select[name="avatar_id"]').selectOption(original);
  expect(await submit(form)).toBe("Profile saved.");
  expect(
    (await row<{ avatar_id: string | null }>("profile", "avatar_id", {}))
      ?.avatar_id ?? ""
  ).toBe(original);
});

test("delete removes the row and the file", async ({ page }) => {
  const before = await mediaCount();
  for (const m of [img, pdf]) {
    await open(page, `/admin/media/${m.id}`);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForURL(/\/admin\/media\?deleted=1$/);
    await expect(page.locator("main").getByText("Deleted.")).toBeVisible();
    expect(await row("media", "id", { id: m.id })).toBeNull();
    expect((await fetch(publicUrl(m.path))).status).toBeGreaterThanOrEqual(400);
  }
  expect(await mediaCount()).toBe(before - 2);
});

test("an image in use (the fixture cover) can't be deleted", async ({
  page,
}) => {
  const { media } = await fixtureIds();
  await open(page, `/admin/media/${media}`);
  await expect(page.locator("main")).toContainText("E2E Fixture Project");
  await expect(page.getByRole("button", { name: "Delete" })).toBeDisabled();
});
