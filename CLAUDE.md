@AGENTS.md

# miravicson.com

Personal portfolio and blog for Victor Ughonu. It is built on the Next.js + Supabase starter kit (the README is still the starter's), with Next 16.5 (App Router, Turbopack), React 19, Tailwind 4 and TypeScript 5.

## Commands

Package manager: **pnpm**. Node version: see `.nvmrc`.

| Task | Command |
| --- | --- |
| Dev server | `pnpm dev` (only one `next dev` can run per project) |
| Production build | `pnpm build` |
| Serve the build | `pnpm exec next start -p <port>` |
| Type-check | `pnpm exec tsc --noEmit` |
| Lint + format check | `pnpm check` (Biome; `pnpm check:fix` to apply) |
| Local Supabase (needs Docker) | `pnpm db:start` / `pnpm db:stop` |
| Apply migrations locally | `pnpm db:reset` (wipes the **local** DB only) |
| Database tests (pgTAP) | `pnpm db:test` (`supabase/tests/database/*.test.sql`) |
| Schema lint | `pnpm db:lint` |
| New migration | `pnpm db:new <name>`, then `pnpm db:reset`, `pnpm db:test`, `pnpm db:types` |
| Regenerate DB types | `pnpm db:types` (writes `lib/supabase/database.types.ts`) |
| Point `pnpm dev` at the local stack | `pnpm db:env` (writes `.env.development.local`; `--force` to overwrite) |
| Seed content from `lib/data/data.ts` | `pnpm db:seed` (inserts missing rows only, never changes existing ones; `--overwrite` resets them to data.ts; local by default, `--production` is guarded) |
| Add the common-skills catalogue | `pnpm db:seed:skills` (`scripts/data/skill-catalogue.mts`: domain/category tags + ~130 skills, hidden from the tech stack; adds missing ones only; `--dry-run` lists them; `--production` is guarded) |
| Unit tests (Vitest) | `pnpm test` (`tests/unit`; `pnpm test:watch`) |
| Browser tests (Playwright) | `pnpm test:e2e` (`tests/e2e`; local stack only, ~3 min) |
| Build with no published posts | `pnpm test:empty-build` |

- Without a TTY, Supabase CLI commands can wait silently for input: run them with `< /dev/null`. To apply a new migration locally without wiping data, use `pnpm exec supabase migration up`; a new file's timestamp must sort after the last applied one.
- Changes to `supabase/config.jsonc` (auth, storage, ports) need `pnpm db:stop && pnpm db:start`; `db:reset` does not reload them.
- To verify a change: `tsc`, `pnpm check`, `pnpm test`, then `pnpm test:e2e` (it builds and serves the site itself). Add tests with the change: pure logic in `tests/unit`, behaviour in `tests/e2e`.
- **Tests** run locally only (no CI). `tests/e2e/support/env.mts` loads `.env.development.local` and refuses any Supabase that isn't localhost.
  - Each run seeds `e2e-…` fixtures (`tests/e2e/support/fixtures.mts`) before `next build`, since public pages are prerendered from the database, and removes every `e2e` row after. Name anything a test creates `e2e-…` / `E2E …` so the cleanup catches it, and add new tables to `clean()`.
  - Assert relative to fixtures, never to real local content (it is yours to edit). A test that changes a real row (profile, SEO) must put it back through the admin, so the cache refreshes too.
  - Admin tests reuse a saved login (`auth.setup.ts`). The logout test uses its own user: sign-out ends every session of a user.
  - Next keeps previous pages mounted but hidden: after a client navigation, scope locators with `.filter({ visible: true })` or `getByRole`.
  - A form that disappears after its action (e.g. "Split the summary") shows no status: check the database with `expect.poll` instead.
  - `next build` type-checks `tests/` too. Playwright loads the helpers as CommonJS: no `import.meta` or top-level `await` in `tests/e2e`.
- Biome is the only linter/formatter: double quotes, semicolons, 2 spaces, 80 columns. ESLint and Prettier were removed, so don't add them back. `pnpm check` should report 0 errors. There are known warnings, tracked in `DEPENDENCY_UPGRADE_STATE.md`.
- `next build` rewrites `next-env.d.ts`. Don't commit that change.

## Database workflow (production safety)

- **Dev never touches production.** `.env.development.local` (git-ignored, created by `pnpm db:env`) points `pnpm dev` at the local stack. Next loads it before `.env.local` only when `NODE_ENV=development`, so `pnpm build` / `next start` keep using production. If it's missing, `pnpm dev` silently uses production: recreate it first.
- **Scripts that write data** (`scripts/*.mts`) call `ensureWritableTarget()` from `scripts/lib/target.mts`. The local stack is allowed. Anything else needs `--production` **and** the project ref, typed at the prompt or passed as `CONFIRM_PROJECT_REF`.
- **Migrations** are numbered SQL files in `supabase/migrations/`. Supabase records applied versions per database (`supabase_migrations.schema_migrations`), and `db push` applies only new files in order, each file in one transaction.
  - Never edit a migration that has already reached production; add a new one.
  - No schema changes in the dashboard. If one happens, capture it with `supabase db diff --remote -f <name>`.
  - Every new table needs RLS plus a pgTAP test in `supabase/tests/database/`.
  - Breaking changes use expand → contract: add the new shape and deploy code that uses it, then remove the old shape in a later migration. A migration must work with the code that is live at the time.
- **Releasing a schema change:**
  1. Local: `pnpm db:reset && pnpm db:test && pnpm db:lint && pnpm db:types`, then the app checks.
  2. PR: include the output of `pnpm exec supabase db push --remote --dry-run`. Supabase CLI 3.x commands target the **local** stack unless given `--remote` (`--linked` is deprecated). Check the `Target:` line in every output.
  3. Before pushing: `pnpm exec supabase db dump --remote -f backups/<timestamp>-prod-schema.sql`, and again with `--data-only`. `backups/` is git-ignored because dumps can hold personal data. The Free plan has no point-in-time restore.
  4. `pnpm exec supabase db push --remote`, **only with the user's explicit go-ahead**, just before merging the code that needs it. Without a TTY the push stops at its confirmation prompt yet still prints "Finished supabase db push"; add `--yes` (after the go-ahead), then confirm with `migration list --remote` that every local version has a remote match.
  5. Merge; Vercel deploys.
- **Never** run `db push --remote`, `db reset --remote`, `db dump --remote`, or any command against the production project, or point a script at it, without the user's explicit go-ahead in the current conversation.

## Layout

- `app/(home)/`: the public site (home, `about`, `articles`, `projects`, `resume`, `work`), sharing `layout.tsx` (navbar and footer), `loading.tsx` and `not-found.tsx`.
  - The layout also renders `AdminShortcut`, a floating "Admin" button shown only to a signed-in admin. It checks the session in the browser (`useIsAdmin` in `lib/supabase/use-is-admin.ts`), so public pages stay prerendered; it's a convenience, not a gate.
- `app/not-found.tsx`: 404 page for unmatched URLs. It reuses the `(home)` layout and 404 UI, because `(home)/not-found.tsx` only covers routes inside that group.
- `app/auth/*`, `app/protected/`: Supabase auth pages from the starter.
- `app/admin/`: the CMS admin (Phase 3, see `CMS_PLAN.md`). Three gates: the proxy (signed-out → login with `?next=`, non-admin → 404), `requireAdmin()` / `adminClient()` in `lib/admin/auth.ts`, then RLS.
  - Pages read and Server Actions write through `lib/admin/*` (never `@supabase/*` directly). Each action validates with a zod schema from `lib/admin/schemas.ts`, then calls `updateTag(<tag>)` with the tag the matching `lib/content` getter uses, so the public site updates without a rebuild.
  - Forms: `components/admin/action-form.tsx` (`useActionState`) with the fields in `components/admin/fields.tsx`.
  - CV data (Phase 7): `lib/admin/cv.ts`. Skills carry domain/category tags (never blog topics); a highlight may only link skills of its own role. Link tables are replaced wholesale on save. Checkbox groups (`CheckboxGroupField`) submit repeated names: read them with `FormData.getAll` + `idListSchema`, and pass `formValuesWithLists` so a failed save keeps the ticks.
  - Every admin page folder needs a `loading.tsx` (re-export `AdminPageLoading`). Admin pages read the session, and a boundary only shows again when you navigate into its own folder, so a parent one doesn't cover moves between admin pages; without it Next's instant-navigation check warns in dev ("uncached data during a navigation").
  - An UPDATE that RLS denies returns no error and changes 0 rows. When testing a save, check the stored value, not the success message.
  - Media uploads go from the browser straight to Storage (`lib/storage/browser.ts`), then a Server Action registers the row using the type and size Storage reports. A new column that references `public.media` must be added to `collectUses()` in `lib/admin/media.ts`; `supabase/tests/database/media.test.sql` fails until it is.
- `proxy.ts` → `lib/supabase/proxy.ts`: Next 16's "Proxy" (formerly middleware). It refreshes the Supabase session and redirects logged-out users only on routes listed in `PROTECTED_ROUTES`. Every other route is public.
- **Content system (in progress, see `CMS_PLAN.md`):** content is moving into Supabase Postgres + Storage.
  - Layering rule: pages and components never import `@supabase/*`. They read through `lib/content/*`, and files go through `lib/storage/*`. Only those modules and `lib/supabase/*` know Supabase exists.
  - `lib/supabase/public.ts` is the cookie-less read client (safe inside `"use cache"`). `lib/supabase/server.ts` / `client.ts` carry the user session.
  - Access rules: RLS on every table. `public.is_admin()` (JWT `app_metadata.role = admin`) is the only admin check. Make a user admin with `node scripts/set-admin.mts <email>` (needs `SUPABASE_URL` and `SUPABASE_SECRET_KEY`).
  - Files are referenced as `media:<id>`. `mediaUrl()` in `lib/storage` is the only place that turns a media row into a URL.
- **Blog** (`lib/blog/`): posts are Markdown + directives in `posts.body_md`, never MDX, so no stored content can run code.
  - `pipeline.ts`: remark (GFM, directives) → registry validation → sanitize (allow-list built from the registry) → Shiki. Unknown or invalid directives render as their text.
  - `registry.ts` + `components/<name>/{schema.ts,render.tsx}`: one folder per custom element, rendered as `x-<name>`. `components.tsx` maps standard and registry elements to React; `render.tsx` exports `PostBody`.
  - `registry.ts`, the schemas and `analyze.ts` use relative imports (no `@/`), so `scripts/*.mts` can import them.
  - Images are written `::image{src="media:<id>"}`; `getMediaByIds` resolves them with stored width/height.
- `lib/content/posts.ts`: `getPublishedPosts`, `getPostSlugs`, `getPost`, `getRedirectedSlug`. The article page 308s old slugs from `post_slug_redirects` and calls `notFound()` otherwise.
- `lib/data/data.ts`: the old hard-coded content. Since Phase 2 it is only the seed source for `pnpm db:seed`; pages read the database through `lib/content`. It goes away in Phase 6.
- **Builds read Supabase:** `getProfile()` throws if the profile row is missing, so building against an unseeded database fails on purpose. To build against the local stack: `set -a; source .env.development.local; set +a; pnpm build`.
- Site-wide SEO (`app/layout.tsx` `generateMetadata`) and the home hero heading (`profile.headline`, one line per row) come from the `profile` row. Share images still come from `app/opengraph-image.png` / `twitter-image.png`.
- Icons: the CMS stores refs like `iconify:simple-icons:typescript`; `components/icons/ref-icon.tsx` maps them to components.
- `components/`: site components. `components/ui/` holds shadcn/ui components.
- **Styling** (see README "Styling"): Tailwind v4 + CSS Modules only. The theme lives in `styles/globals.css` (no `tailwind.config`, no PostCSS config; `@tailwindcss/turbopack` in `next.config.ts`).
  - Colours are CSS variables defined once with a `.dark` override: use `text-primary-text`, `bg-top-background`…, never `dark:` pairs for them. New colours: `--site-<name>` in `:root`/`.dark`, mapped in `@theme inline`.
  - In v4, utilities beat `@layer components` regardless of specificity. A component rule that must win goes outside any layer.
  - CSS Modules that use `@apply` need `@reference "…/styles/globals.css";` at the top.
  - Icons: `lucide-react` for UI; brand logos via CMS refs `iconify:<set>:<name>` rendered by `components/icons/ref-icon.tsx` (installed sets: `simple-icons`, `bxl`). Don't add other icon libraries.
  - Don't re-add `styled-components`/`styled-icons`, Heroicons, `tailwindcss-animate`, Autoprefixer or a PostCSS config.
- Path alias: `@/*` → the repo root.

## Next.js config notes

- `cacheComponents: true`, so `"use cache"` and partial prerendering are on. With Cache Components:
  - `dynamicParams` isn't available.
  - A `notFound()` that runs after the shell has started streaming gives a 200 with `noindex`, not a 404.
- `experimental.staleTimes.dynamic: 30`: a dynamic page visited in the last 30s is reused on client navigation (Next's default is 0). Server Actions that call `updateTag` clear it, and Logout calls `router.refresh()` for the same reason. Dev doesn't prefetch, so loading states show more often there than in production.
- `partialPrefetching: false` is intentional. Turning it on made unknown article slugs return soft 404s. Revisit in the next Next major.

## Writing articles

- Posts live in the `posts` table and are edited at `/admin/posts` (MDXEditor, `components/admin/post-editor/`). Saves go through `lib/admin/posts.ts` and refresh the tags `posts` / `post:<slug>`. A SQL edit doesn't invalidate them: locally `rm -rf .next/cache` before rebuilding.
- The editor sits inside the post `<form>`: any text field in a custom directive editor must stop Enter (it would save the post). MDXEditor's toolbar wraps on purpose: when it scrolls, its view switch covers the last buttons.
- MDXEditor writes image refs as `media\:<id>`; `savePost` stores them unescaped.
- MDXEditor shares one undo history between the root and nested editors (highlight, callout), and Lexical replays each entry on the editor that recorded it. Code that removes a nested editor must fix the history itself (see `HighlightEditor`). Redo after undoing a highlight change does nothing. `lexical` is a direct dependency pinned to MDXEditor's version, so there is only one copy.
- Draft preview: `/api/draft?id=<post id>` (admin only) enables draft mode; the article page then reads through `lib/content/preview.ts` with the admin's session (RLS hides drafts from anyone else). In draft mode a missing post is a soft 404 (200 + noindex).
- Scheduled posts go live on their own: the post getters call `next_scheduled_post_at()` and expire their cache then (`scheduleAwareLife` in `lib/content/posts.ts`).
- Custom elements: `:highlight[text]`, `::image{src="media:<id>" alt caption size=inline|wide|full}`, `:::callout[Title]{type=note|tip|warning|danger}` (label before attributes). Code fences take a meta: ```` ```ts title="x.ts" {2,4-5} showLineNumbers ````.
- Public blog routes: `/articles` (featured, topic chips, search `?q=` in Suspense: the full list is the prerendered fallback), `/articles/tags/<tag>`, `/articles/series/<slug>`, per-post `opengraph-image` / `twitter-image`, `/feed.xml`, `/feed.json`, `/sitemap.xml`, `/robots.txt`. Topic and series pages 404 when nothing live uses them; like the post page, their `generateStaticParams` return a placeholder when empty.
- List logic (featured, topics, series, older/newer, related) is pure functions over `getPublishedPosts()` in `lib/content/post-lists.ts`; no extra queries per page.
- Heading ids and the table of contents come from `lib/blog/pipeline.ts` (after sanitising). `lib/blog/tree.ts` caches the rendered tree, shared by the page, the TOC and the feeds. Feeds use `lib/blog/html.ts`, which turns custom elements into plain HTML with absolute URLs; a new registry component needs a case there too.
- Page metadata merges shallowly: a page that sets `alternates` (canonical) must also pass `types: FEED_LINKS` (`lib/feeds/links.ts`), or the feed links disappear from that page.
- Absolute URLs (feeds, sitemap, robots, JSON-LD) come from `getSiteUrl()` (`profile.seo.baseUrl`). Use the canonical host there (`https://www.miravicson.com`).
- The MDX sources and import script were removed after the production import. A local `pnpm db:reset` leaves no posts: write some in `/admin/posts`.
- Format post dates in UTC (`toISOString`); `Intl.DateTimeFormat` fails the prerender under Cache Components.

## Environment

Copy `.env.example` to `.env.local`. The Supabase URL and publishable key are needed for auth. If they're missing, the proxy skips the auth check. `lib/getLatestRepos.ts` uses `GITHUB_AUTH_TOKEN`. The other `GITHUB_*` variables in `.env.example` are unused.

## Tracking

`DEPENDENCY_UPGRADE_STATE.md` records the dependency-upgrade history and the open follow-ups (Phase 5 majors, Biome warnings). Update it when you finish one of those items.
