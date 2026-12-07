/**
 * Post editor (Phase 4b): create, write with the custom elements, save,
 * draft preview, publish, rename (redirect), revisions, series, topics,
 * scheduling, non-ASCII text, delete.
 */
import { expect, type Page, test } from "@playwright/test";
import { ADMIN_STATE, db } from "./support/env.mts";
import { collectErrors, get, hydrated, open, row } from "./support/helpers";

test.describe.configure({ mode: "serial" });

type Post = {
  id: string;
  status: string;
  body_md: string;
  published_at: string | null;
  word_count: number;
  excerpt: string | null;
  series_id: string | null;
  series_order: number | null;
  updated_at: string;
  title: string;
};
const post = (slug: string) => row<Post>("posts", "*", { slug });
const revisions = async (id: string) =>
  (
    await db
      .from("post_revisions")
      .select("note, body_md")
      .eq("post_id", id)
      .order("created_at")
  ).data ?? [];

let page: Page;
let errors: string[];
let id: string;

test.beforeAll(async ({ browser }) => {
  // One page for the whole suite: each step continues from the last.
  const context = await browser.newContext({
    storageState: ADMIN_STATE,
    viewport: { width: 1400, height: 1000 },
  });
  page = await context.newPage();
  errors = collectErrors(page, [/Failed to load resource.*404/]);
  page.on("dialog", (d) => d.accept());
});
test.afterAll(async () => {
  await page.context().close();
  await db.from("posts").delete().like("slug", "e2e-post%");
  await db.from("posts").delete().eq("slug", "e2e-emoji");
  await db.from("series").delete().eq("slug", "e2e-post-series");
  await db.from("tags").delete().eq("slug", "e2e-new-topic");
});

const main = () => page.locator("main");
const editor = () =>
  page.locator('.mdxeditor [contenteditable="true"]').first();
const status = () =>
  main().locator('[role="status"]').filter({ visible: true });

async function editorReady() {
  await expect(editor()).toBeVisible({ timeout: 30_000 });
  await hydrated(page);
}

async function save() {
  await main().getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    main().getByRole("button", { name: "Save", exact: true })
  ).toBeEnabled();
  await page.waitForTimeout(300);
  return (await status().allTextContents()).join(" | ");
}

async function setField(name: string, value: string) {
  const el = main()
    .locator(`[name="${name}"]`)
    .filter({ visible: true })
    .first();
  if ((await el.evaluate((e) => e.tagName)) === "SELECT")
    await el.selectOption(value);
  else await el.fill(value);
}

/** Sets the publish time (local time in the browser). */
async function setPublishAt(date: Date) {
  await page.evaluate((ms) => {
    const d = new Date(ms);
    const pad = (n: number) => String(n).padStart(2, "0");
    const v = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const el = document.querySelector<HTMLInputElement>(
      'main input[type="datetime-local"]'
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )!.set!.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, date.getTime());
}

const tool = (label: string) =>
  page.locator(`.mdxeditor-toolbar button[aria-label="${label}"]`);

/** Puts the caret at the end of the root paragraph containing `text`. */
async function caretAfter(text: string) {
  await page.evaluate((t) => {
    const root = document.querySelector<HTMLElement>(
      '.mdxeditor [contenteditable="true"]'
    )!;
    const p = [...root.querySelectorAll(":scope > p")].find((x) =>
      x.textContent?.includes(t)
    )!;
    root.focus();
    const r = document.createRange();
    r.selectNodeContents(p);
    r.collapse(false);
    const sel = getSelection()!;
    sel.removeAllRanges();
    sel.addRange(r);
  }, text);
  await page.waitForTimeout(200);
}

test("list and status filters match the database", async () => {
  const { data } = await db.from("posts").select("status");
  const count = (s: string) => data?.filter((p) => p.status === s).length ?? 0;
  await open(page, "/admin/posts");
  await expect(main().locator("ul > li")).toHaveCount(data?.length ?? 0);
  const filters = main().locator("nav[aria-label='Filter by status']");
  await expect(filters).toContainText(`Published (${count("published")})`);
  await expect(filters).toContainText(`Draft (${count("draft")})`);
});

test("create a draft (title and slug required)", async () => {
  await open(page, "/admin/posts/new");
  await main().getByRole("button", { name: "Create draft" }).click();
  await expect(status()).toContainText(/fix the highlighted/i);
  await setField("title", "E2E Post");
  await setField("slug", "e2e-post");
  await main().getByRole("button", { name: "Create draft" }).click();
  await page.waitForURL(/\/admin\/posts\/[0-9a-f-]{36}\?created=1/);
  id = page.url().match(/posts\/([0-9a-f-]{36})/)![1];
  await editorReady();
  expect((await post("e2e-post"))?.status).toBe("draft");
});

test("write with callout, highlight and a library image; save", async () => {
  await editor().click();
  await page.keyboard.type("Hello from the editor. ");
  await expect(
    page.locator("span", { hasText: /^Unsaved changes$/ })
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Second paragraph.");

  await caretAfter("Second paragraph.");
  await page.keyboard.press("Enter");
  await tool("Callout").click();
  await page.locator('select[aria-label="Callout type"]').selectOption("tip");

  await caretAfter("Hello from the editor.");
  await tool("Highlight").click();
  await page.waitForTimeout(400);
  await page.keyboard.type("marked");

  await caretAfter("Second paragraph.");
  await tool("Image from the media library").click();
  await page.locator("dialog[open] ul li button").first().click();
  await expect(editor().locator("img").first()).toBeVisible();

  await setField("new_topics", "E2E New Topic");
  expect(await save()).toMatch(/Saved\./);
  const row = (await post("e2e-post"))!;
  expect(row.body_md).toContain("Hello from the editor.");
  expect(row.body_md).toMatch(/:::callout\{type="?tip"?\}/);
  expect(row.body_md).toContain(":highlight[marked]");
  expect(row.body_md).toMatch(/!\[[^\]]*\]\(media:[0-9a-f-]{36}/);
  expect(row.body_md).not.toContain("media\\:");
  expect(row.word_count).toBeGreaterThan(0);
  expect(row.excerpt).toContain("Hello from the editor");
  const { data: tags } = await db
    .from("post_tags")
    .select("tag:tag_id(slug, group)")
    .eq("post_id", id);
  expect(tags).toContainEqual({
    tag: { slug: "e2e-new-topic", group: "topic" },
  });
  expect(await revisions(id)).toHaveLength(1);
});

test("a draft is private; preview shows it to the admin only", async () => {
  expect((await get("/articles/e2e-post")).status).toBe(404);
  expect((await get(`/api/draft?id=${id}`)).status).toBe(404);

  const preview = await page.context().newPage();
  await preview.goto(`/api/draft?id=${id}`);
  await expect(preview).toHaveURL(/\/articles\/e2e-post$/);
  await expect(preview.locator("body")).toContainText("Draft preview");
  await expect(preview.locator("body")).toContainText("status: draft");
  await expect(preview.locator("article")).toContainText(
    "Hello from the editor"
  );
  await expect(preview.locator("aside[role=note]")).toBeVisible();
  // Images are lifted out of paragraphs.
  await expect(preview.locator("article figure img").first()).toBeVisible();
  await expect(preview.locator("article p figure")).toHaveCount(0);
  await expect(
    preview.locator("article p", { hasText: /^Second paragraph\.$/ })
  ).toHaveCount(1);

  // The bypass cookie alone (no admin session) can't read the draft: soft 404.
  const bypass = (await preview.context().cookies()).find(
    (c) => c.name === "__prerender_bypass"
  );
  expect(bypass).toBeTruthy();
  const res = await get("/articles/e2e-post", {
    headers: { cookie: `__prerender_bypass=${bypass!.value}` },
  });
  const text = await res.text();
  expect(text).not.toMatch(/Hello from the editor|E2E Post/);
  expect(text).toContain("noindex");

  await preview.locator("form[action='/api/draft/disable'] button").click();
  await expect(preview.locator("body")).not.toContainText("Draft preview");
  await expect(preview.locator("body")).not.toContainText(
    "Hello from the editor"
  );
  expect(
    (await preview.context().cookies()).some(
      (c) => c.name === "__prerender_bypass"
    )
  ).toBe(false);
  await preview.close();
});

test("scheduling in the past is refused; typed text kept", async () => {
  await setField("status", "scheduled");
  await setPublishAt(new Date(Date.now() - 3_600_000));
  await save();
  await expect(
    main()
      .locator('input[type="datetime-local"]')
      .locator("xpath=ancestor::div[1]")
  ).toContainText("future");
  expect((await post("e2e-post"))?.status).toBe("draft");
  expect(await main().locator('input[name="body_md"]').inputValue()).toContain(
    "Hello from the editor"
  );
});

test("publish: public at once, listed", async () => {
  await setField("status", "published");
  await setPublishAt(new Date(Date.now() - 60_000));
  await save();
  const row = (await post("e2e-post"))!;
  expect(row.status).toBe("published");
  expect(row.published_at).toBeTruthy();
  const res = await get("/articles/e2e-post");
  expect(res.status).toBe(200);
  expect(await res.text()).toContain("Hello from the editor");
  expect(await (await get("/articles")).text()).toContain(
    'href="/articles/e2e-post"'
  );
});

test("rename: the old slug 308s to the new one", async () => {
  await setField("slug", "e2e-post-2");
  expect(await save()).toMatch(/redirects/);
  const old = await get("/articles/e2e-post");
  expect(old.status).toBe(308);
  expect(old.headers.get("location")).toMatch(/\/articles\/e2e-post-2$/);
  expect((await get("/articles/e2e-post-2")).status).toBe(200);
});

test("revisions: a second save adds one; restore puts the old text back", async () => {
  await editor().locator("p").first().click();
  await page.keyboard.press("End");
  await page.keyboard.type(" Second version.");
  await save();
  expect(await revisions(id)).toHaveLength(2);

  await open(page, `/admin/posts/${id}`);
  await editorReady();
  await main().getByRole("button", { name: "Restore" }).first().click();
  await expect
    .poll(async () => (await post("e2e-post-2"))?.body_md)
    .not.toContain("Second version");
  expect((await post("e2e-post-2"))?.body_md).toContain(
    "Hello from the editor"
  );
  expect((await revisions(id)).at(-1)?.note).toMatch(/^Restored/);
  expect(await (await get("/articles/e2e-post-2")).text()).not.toContain(
    "Second version"
  );
});

test("series: a part number is required", async () => {
  await open(page, "/admin/series");
  await setField("title", "E2E Post Series");
  await setField("slug", "e2e-post-series");
  await main().getByRole("button", { name: "Add series" }).click();
  await expect
    .poll(() => row("series", "id", { slug: "e2e-post-series" }))
    .not.toBeNull();
  const series = (await row<{ id: string }>("series", "id", {
    slug: "e2e-post-series",
  }))!;

  await open(page, `/admin/posts/${id}`);
  await editorReady();
  await setField("series_id", series.id);
  expect(await save()).toMatch(/fix the highlighted/i);
  await setField("series_order", "1");
  await save();
  expect(await post("e2e-post-2")).toMatchObject({
    series_id: series.id,
    series_order: 1,
  });
});

test("topics page lists the new topic with its post count", async () => {
  await open(page, "/admin/topics");
  await expect(main().locator('input[value="e2e-new-topic"]')).toHaveCount(1);
  await expect(main()).toContainText(/1 post\b/);
});

test("a scheduled post goes live at its time without a save", async () => {
  test.setTimeout(240_000);
  await open(page, `/admin/posts/${id}`);
  await editorReady();
  await setField("status", "scheduled");
  await setPublishAt(new Date(Date.now() + 120_000));
  await save();
  const row = (await post("e2e-post-2"))!;
  expect(row.status).toBe("scheduled");
  expect((await get("/articles/e2e-post-2")).status).toBe(404);
  expect(await (await get("/articles")).text()).not.toContain("e2e-post-2");

  await page.waitForTimeout(
    Math.max(0, Date.parse(row.published_at!) - Date.now() + 5000)
  );
  await expect
    .poll(
      async () =>
        (await get("/articles/e2e-post-2")).status === 200 &&
        (await (await get("/articles")).text()).includes("e2e-post-2"),
      { timeout: 30_000, intervals: [3000] }
    )
    .toBe(true);
});

test("emoji and non-ASCII text survive an edit; Enter in a callout title doesn't save", async () => {
  const BODY =
    "## Spiced up 😄\n\nIntro paragraph – with “quotes” and ünïcödé.\n\n- one 🍕\n- two\n\n:highlight[Thanks for reading 🙏]\n";
  const { data, error } = await db
    .from("posts")
    .insert({
      slug: "e2e-emoji",
      title: "Emoji 🎉",
      body_md: BODY,
      status: "published",
      published_at: new Date(Date.now() - 86_400_000).toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  await open(page, `/admin/posts/${data.id}`);
  await editorReady();
  await caretAfter("Intro paragraph");
  await page.keyboard.type(" Edited.");
  await caretAfter("Edited.");
  await page.keyboard.press("Enter");
  await tool("Callout").click();
  const title = page.locator('input[aria-label="Callout title"]');
  const before = (await post("e2e-emoji"))!.updated_at;
  await title.click();
  await page.keyboard.type("Note title");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  expect((await post("e2e-emoji"))!.updated_at).toBe(before);

  await save();
  const saved = (await post("e2e-emoji"))!;
  for (const t of ["😄", "🍕", "🙏", "“quotes”", "ünïcödé", "–", "Edited."]) {
    expect(saved.body_md).toContain(t);
  }
  expect(saved.title).toBe("Emoji 🎉");
  expect(saved.body_md).toMatch(/:::callout\{[^}]*title="Note title"/);
  // The first save also keeps the version from before it.
  const revs = await revisions(data.id);
  expect(revs).toHaveLength(2);
  expect(revs[0]).toMatchObject({ body_md: BODY });
  expect(revs[0].note).toMatch(/before the first save/);
});

test("delete: back to the list; post and redirect gone", async () => {
  await open(page, `/admin/posts/${id}`);
  await editorReady();
  await main().getByRole("button", { name: "Delete" }).click();
  await page.waitForURL(/\/admin\/posts\?deleted=1/);
  expect(await post("e2e-post-2")).toBeNull();
  expect((await get("/articles/e2e-post-2")).status).toBe(404);
  expect((await get("/articles/e2e-post")).status).toBe(404);
});

test("no console errors", () => {
  expect(errors).toEqual([]);
});
