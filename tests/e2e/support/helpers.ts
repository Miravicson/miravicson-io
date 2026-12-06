import { expect, type Locator, type Page } from "@playwright/test";
import { BASE_URL, db } from "./env.mts";

type Account = { email: string; password: string };

/** Creates the user if needed, resets its password and admin role. */
export async function ensureUser(
  account: Account,
  { admin }: { admin: boolean }
) {
  const app_metadata = { role: admin ? "admin" : null };
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    const user = data.users.find((u) => u.email === account.email);
    if (user) {
      const r = await db.auth.admin.updateUserById(user.id, {
        password: account.password,
        app_metadata,
      });
      if (r.error) throw r.error;
      return;
    }
    if (data.users.length < 200) break;
  }
  const r = await db.auth.admin.createUser({
    ...account,
    email_confirm: true,
    app_metadata,
  });
  if (r.error) throw r.error;
}

/** Signs in through the login form and waits to land on `next`. */
export async function login(page: Page, account: Account, next: string) {
  await page.goto(`/auth/login?next=${encodeURIComponent(next)}`);
  await page.locator("#email").fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => u.pathname === next);
}

/**
 * Collects page errors and console errors. Check with
 * `expect(errors).toEqual([])` at the end of a suite.
 */
export function collectErrors(page: Page, ignore: RegExp[] = []) {
  const errors: string[] = [];
  const keep = (text: string) => !ignore.some((re) => re.test(text));
  page.on("pageerror", (e) => keep(String(e)) && errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" && keep(m.text())) errors.push(m.text());
  });
  return errors;
}

/** Waits until React has hydrated the page (a form button has props). */
export async function hydrated(page: Page) {
  await page.waitForFunction(() => {
    // Not just any input: React adds hidden inputs for Server Action forms
    // that never get props.
    const el = document.querySelector(
      'main form button[type="submit"], main input[type="file"], main li[data-id] input'
    );
    return !el || Object.keys(el).some((k) => k.startsWith("__react"));
  });
}

/** Opens a page, waits past the loading skeleton and for hydration. */
export async function open(page: Page, path: string) {
  const res = await page.goto(path);
  await expect(page.locator("main").getByText("Loading…")).toHaveCount(0);
  await hydrated(page);
  return res;
}

/** A <section> by its h2 (prefix match: "Education" finds "Education (1)"). */
export function section(page: Page, heading: string): Locator {
  return page.locator("section").filter({
    has: page.locator("h2", {
      hasText: new RegExp(`^${escapeRegExp(heading)}`),
    }),
  });
}

/** The form's status message after submitting with `button`. */
export async function submit(form: Locator, button = "Save") {
  await form.getByRole("button", { name: button, exact: true }).click();
  const status = form.locator('[role="status"]');
  await expect(status).not.toHaveText("");
  await expect(form.getByRole("button", { name: "Saving…" })).toHaveCount(0);
  return (await status.textContent()) ?? "";
}

/** The form inside `scope` that contains `text`. */
export function formWith(scope: Locator, text: string | RegExp): Locator {
  return scope.locator("form").filter({ hasText: text });
}

/** Fetches a public page's HTML, outside the browser (no session). */
export async function html(path: string) {
  return (await fetch(`${BASE_URL}${path}`)).text();
}

/** Fetches without following redirects. */
export function get(path: string, init: RequestInit = {}) {
  return fetch(`${BASE_URL}${path}`, { redirect: "manual", ...init });
}

/** Selects one row with the service client; throws on error. */
export async function row<T = Record<string, unknown>>(
  table: string,
  select: string,
  where: Record<string, string | number | boolean>
): Promise<T | null> {
  let q = db.from(table).select(select);
  for (const [k, v] of Object.entries(where)) q = q.eq(k, v);
  const { data, error } = await q.limit(1).maybeSingle();
  if (error) throw error;
  return data as T | null;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
