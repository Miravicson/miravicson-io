/**
 * Editor details: the Highlight button wraps a selection and toggles off
 * inside a highlight (also in a callout), undo works across it, and the
 * toolbar stays visible while scrolling a long post. Plus: no sideways
 * scroll on public pages.
 */
import { expect, type Page, test } from "@playwright/test";
import { db } from "./support/env.mts";
import { FX } from "./support/fixtures.mts";
import { collectErrors, hydrated } from "./support/helpers";

const paragraphs = Array.from(
  { length: 40 },
  (_, i) => `Paragraph ${i} has some words in it.`
).join("\n\n");
const BODY = `Pick the wordy one here please.\n\n:::callout{type="note"}\nInside :highlight[cal 😄] here\n:::\n\n${paragraphs}\n`;

let postId: string;
test.beforeAll(async () => {
  const { data, error } = await db
    .from("posts")
    .insert({ slug: "e2e-hl", title: "HL", body_md: BODY, status: "draft" })
    .select("id")
    .single();
  if (error) throw error;
  postId = data.id;
});
test.afterAll(async () => {
  await db.from("posts").delete().eq("id", postId);
});

const md = (page: Page) => page.locator('input[name="body_md"]').inputValue();
const line = async (page: Page, has: string) =>
  (await md(page)).split("\n").find((l) => l.includes(has));
const toggle = (page: Page) =>
  page.locator(".mdxeditor-toolbar button[aria-pressed]");

/** Clicks inside the editor paragraph whose text is exactly `text`. */
async function clickIn(page: Page, text: string, frac = 0.3) {
  const p = page
    .locator(".mdxeditor [contenteditable] p")
    .filter({
      hasText: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`),
    })
    .first();
  await p.scrollIntoViewIfNeeded();
  const box = (await p.boundingBox())!;
  await page.mouse.click(box.x + box.width * frac, box.y + box.height / 2);
  await page.waitForTimeout(300);
}

test("highlight button: wrap, toggle off, undo, inside a callout", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(`/admin/posts/${postId}`);
  await expect(
    page.locator('.mdxeditor [contenteditable="true"] > *').first()
  ).toBeVisible({
    timeout: 30_000,
  });
  await hydrated(page);
  await page.waitForTimeout(1000);

  // Double-click a word, then click Highlight with the mouse.
  const word = await page.evaluate(() => {
    const el = [
      ...document.querySelectorAll('.mdxeditor [contenteditable="true"] p'),
    ].find((x) => x.textContent?.includes("wordy"))!;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let t = w.nextNode();
    while (t && !t.textContent?.includes("wordy")) t = w.nextNode();
    const i = t!.textContent!.indexOf("wordy");
    const r = document.createRange();
    r.setStart(t!, i);
    r.setEnd(t!, i + 5);
    const rc = r.getBoundingClientRect();
    return { x: rc.x + rc.width / 2, y: rc.y + rc.height / 2 };
  });
  await page.mouse.dblclick(word.x, word.y);
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe(
    "wordy"
  );
  await page
    .locator('.mdxeditor-toolbar button[aria-label="Highlight"]')
    .click();
  await expect
    .poll(() => md(page))
    .toMatch(/^Pick the :highlight\[wordy\] one here please\./);

  // Inside a highlight the button is pressed; clicking it removes it.
  await clickIn(page, "wordy");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await toggle(page).click();
  await expect
    .poll(() => md(page))
    .toMatch(/^Pick the wordy one here please\./);
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");

  // Wrap part of a phrase, toggle it back to plain text, undo.
  await page.evaluate(() => {
    const el = [
      ...document.querySelectorAll(".mdxeditor [contenteditable] p"),
    ].find((x) => x.textContent?.startsWith("Paragraph 1 "))!;
    const t = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode()!;
    const r = document.createRange();
    r.setStart(t, 12);
    r.setEnd(t, 22);
    (el.closest("[contenteditable]") as HTMLElement).focus();
    const sel = getSelection()!;
    sel.removeAllRanges();
    sel.addRange(r);
  });
  await page.waitForTimeout(300);
  await toggle(page).click();
  await expect
    .poll(() => line(page, "Paragraph 1 "))
    .toContain(":highlight[has some w]");
  await clickIn(page, "has some w", 0.5);
  await toggle(page).click();
  await expect
    .poll(() => line(page, "Paragraph 1 "))
    .toBe("Paragraph 1 has some words in it.");
  await page.locator('.mdxeditor-toolbar button[aria-label^="Undo"]').click();
  await expect
    .poll(() => line(page, "Paragraph 1 "))
    .toMatch(/Paragraph 1 :highlight\[has some w\]/);

  // Inside a callout: removing the highlight keeps the emoji text.
  await clickIn(page, "cal 😄");
  await toggle(page).click();
  await expect.poll(() => md(page)).toContain("Inside cal 😄 here");
  expect(await md(page)).toContain(':::callout{type="note"}');

  // Sticky toolbar: stays at the top while scrolling the text…
  await page.evaluate(() =>
    window.scrollTo(
      0,
      document.querySelector(".mdxeditor")!.getBoundingClientRect().top +
        window.scrollY +
        1200
    )
  );
  await page.waitForTimeout(400);
  const sticky = await page.evaluate(() => {
    const t = document
      .querySelector(".mdxeditor-toolbar")!
      .getBoundingClientRect();
    const ed = document.querySelector(".mdxeditor")!.getBoundingClientRect();
    const hit = document.elementFromPoint(t.x + 20, t.y + t.height / 2);
    return {
      top: t.top,
      edTop: ed.top,
      onTop: Boolean(hit?.closest(".mdxeditor-toolbar")),
    };
  });
  expect(Math.abs(sticky.top)).toBeLessThanOrEqual(1);
  expect(sticky.edTop).toBeLessThan(-500);
  expect(sticky.onTop).toBe(true);
  // …and leaves with the editor at its end.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  const end = await page.evaluate(() => ({
    toolbar: document
      .querySelector(".mdxeditor-toolbar")!
      .getBoundingClientRect().bottom,
    editor: document.querySelector(".mdxeditor")!.getBoundingClientRect()
      .bottom,
  }));
  expect(end.toolbar).toBeLessThanOrEqual(end.editor + 1);
  expect(errors).toEqual([]);
});

test.describe("public pages have no sideways scroll", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  for (const path of ["/", "/about", "/articles", `/articles/${FX.part1}`]) {
    for (const width of [375, 1400]) {
      test(`${path} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        expect(
          await page.evaluate(() => {
            window.scrollTo(500, 0);
            return window.scrollX;
          })
        ).toBe(0);
      });
    }
  }
});
