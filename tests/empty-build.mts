/**
 * Builds and serves the site with no published posts (pnpm test:empty-build),
 * the state of a fresh database. The blog's generateStaticParams must still
 * return a placeholder, pages and feeds must render empty, and unknown
 * topics, series and posts must 404.
 *
 * LOCAL stack only. Published posts are hidden by setting them to draft with
 * triggers off (session_replication_role = replica), so updated_at and the
 * content dates don't change, and put back afterwards. Their ids are kept in
 * test-results/empty-build-hidden.json until then: if a run is interrupted,
 * the next one restores them first.
 */
import { execFileSync, spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { ROOT } from "./e2e/support/env.mts";
import { clean } from "./e2e/support/fixtures.mts";

const DB_URL =
  process.env.E2E_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/@(127\.0\.0\.1|localhost):/.test(DB_URL))
  throw new Error("E2E_DB_URL must be the local stack.");
const PORT = 3109;
const BASE = `http://localhost:${PORT}`;
const STATE = `${ROOT}test-results/empty-build-hidden.json`;

const sql = (query: string) =>
  execFileSync("psql", [DB_URL, "-v", "ON_ERROR_STOP=1", "-tAc", query], {
    encoding: "utf8",
  }).trim();

function hide() {
  const ids = sql(
    "select coalesce(json_agg(id), '[]') from public.posts where status = 'published'"
  );
  mkdirSync(`${ROOT}test-results`, { recursive: true });
  writeFileSync(STATE, ids);
  sql(
    "set session_replication_role = replica; update public.posts set status = 'draft' where status = 'published'"
  );
  return (JSON.parse(ids) as string[]).length;
}

function restore() {
  if (!existsSync(STATE)) return;
  const ids = JSON.parse(readFileSync(STATE, "utf8")) as string[];
  if (ids.length) {
    const list = ids
      .map((id) => `'${id.replace(/[^0-9a-f-]/gi, "")}'`)
      .join(",");
    sql(
      `set session_replication_role = replica; update public.posts set status = 'published' where id in (${list})`
    );
  }
  rmSync(STATE);
  console.log(`Restored ${ids.length} published post(s).`);
}

const results: string[] = [];
let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (!ok) failed++;
  results.push(
    `${ok ? "✓" : "✘"} ${name}${detail && !ok ? `  (${detail})` : ""}`
  );
}

restore(); // a previous run that didn't finish
await clean();
let server: ReturnType<typeof spawn> | undefined;
const stop = () => {
  server?.kill();
  restore();
};
process.on("SIGINT", () => {
  stop();
  process.exit(130);
});

try {
  console.log(`Hid ${hide()} published post(s).`);
  rmSync(`${ROOT}.next/cache`, { recursive: true, force: true });
  execFileSync("pnpm", ["exec", "next", "build"], {
    stdio: "inherit",
    env: process.env,
  });
  check("next build succeeds with no published posts", true);

  server = spawn("pnpm", ["exec", "next", "start", "-p", String(PORT)], {
    stdio: "ignore",
    env: process.env,
  });
  for (let i = 0; i < 60; i++) {
    if (
      await fetch(`${BASE}/robots.txt`).then(
        (r) => r.ok,
        () => false
      )
    )
      break;
    await sleep(500);
  }

  const status = async (path: string) =>
    (await fetch(`${BASE}${path}`, { redirect: "manual" })).status;
  for (const path of [
    "/",
    "/articles",
    "/about",
    "/projects",
    "/work",
    "/resume",
  ]) {
    const s = await status(path);
    check(`${path} is 200`, s === 200, String(s));
  }
  // Including the placeholders generateStaticParams returns when empty.
  for (const path of [
    "/articles/anything",
    "/articles/__no-posts__",
    "/articles/tags/__none__",
    "/articles/series/__none__",
  ]) {
    const s = await status(path);
    check(`${path} is 404`, s === 404, String(s));
  }
  const rss = await (await fetch(`${BASE}/feed.xml`)).text();
  check(
    "RSS feed renders with no items",
    /^<\?xml/.test(rss) && /<\/rss>\s*$/.test(rss) && !rss.includes("<item>")
  );
  const json = await (await fetch(`${BASE}/feed.json`)).json();
  check(
    "JSON Feed renders with no items",
    Array.isArray(json.items) && json.items.length === 0
  );
  const sitemap = await fetch(`${BASE}/sitemap.xml`);
  const sitemapXml = await sitemap.text();
  check(
    "sitemap renders without post URLs",
    sitemap.ok && !/\/articles\/[^<]+<\/loc>/.test(sitemapXml)
  );
} catch (e) {
  check("run", false, String(e));
} finally {
  stop();
  try {
    execFileSync("git", ["checkout", "-q", "next-env.d.ts"], { cwd: ROOT });
  } catch {}
}

console.log(
  `\n${results.join("\n")}\n\n${results.length - failed}/${results.length} passed`
);
process.exit(failed ? 1 : 0);
