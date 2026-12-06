# Supabase CMS plan

Branch: `feat/supabase-cms` (cut from `main` @ `4869872` on 2026-12-05). Each phase below ships as its own PR.

## Status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Branch + written plan | DONE |
| 1 | Foundation: Supabase CLI, migrations, RLS, storage bucket, types | DONE (production schema applied 2026-12-05) |
| 2 | Read layer + seed from `lib/data/data.ts` (no visible change) | DONE (production migrations applied and production seeded, 2026-12-05/06) |
| 3 | Admin area (`/admin`) | DONE and live: 3a (#26), 3b (#27), 3c (#29); 3d posts shipped with Phase 4b (#31) |
| S | Styling consolidation: Tailwind v4 + CSS Modules (plain CSS or SCSS) | DONE (branch `feat/styling-s1-tailwind4`, Java icon migration applied to production); Shiki swap moves to Phase 4 |
| 4 | Blog: component registry, MDXEditor (visual ⇄ Markdown), feed features, MDX migration | DONE and live: 4a (#30), 4b (#31), 4c (#32); posts imported to production 2026-12-06 |
| 5 | Gradual Cloudinary → Supabase Storage migration | TODO |
| 7 | CV from data: CV sections, skills/tags, lenses, `/cv` + PDF + JSON Resume | IN PROGRESS: 7a CV data admin (`feat/cms-7a-cv-data`); next 7b `lib/cv` + lenses + `/cv` + JSON Resume, then 7c `/work` and `/resume` from the same data |
| 8 | Job-description-tailored CV (AI) | LATER |
| 6 | Cleanup and docs (runs last) | TODO |

## Context

Content is currently spread across three places, and every edit needs a code change and a deploy:
- `lib/data/data.ts` (201 lines): profile, projects, selected projects, about, experience, social links, SEO. About 10 components import it directly.
- `public/posts/*.mdx`: 4 articles that use custom JSX components.
- Cloudinary (profile and project images), plus `public/img` and `public/pdf` (article images, résumé).

Supabase is only used for auth, from the starter kit. It has no tables and no storage buckets yet.

**Goal:** one source of truth in Supabase.
- Postgres stores the content.
- Supabase Storage stores the files.
- A private `/admin` area, using the existing Supabase Auth, lets you edit posts, pictures and "about me" data.
- Posts are written in **Markdown** (GitHub-flavoured), including code blocks and Mermaid diagrams, with a live preview in the admin.

**Decisions made**
- Supabase with a custom admin area.
- Supabase Storage is the target for files. Cloudinary images migrate over gradually.
- The 4 existing MDX posts are migrated into the CMS.
- One editor (you).
- Hosting: **Vercel**. Supabase plan: **Free** (for now).
- **Draft previews** are wanted (see Phase 4).
- Styling: **Tailwind v4 + CSS Modules** (plain CSS or SCSS), see Phase S.
- Career data is modelled for **CV generation**: role-focused lenses now, job-description-tailored variants later (see CV data model).
- Tech stack icons: icon references stored in the CMS and drawn by code (Iconify), with uploads as a fallback. See "Icons" (**decided**).
- Blog posts are stored as **Markdown with directives**. Every blog element is a component in a **registry** whose rendering you can customise, edited in **MDXEditor**, which switches between visual, Markdown and diff views (see Phase 4).
- Posts get a full blog-feed model: tags, series, scheduling, reading time, search, RSS, slug redirects, revisions (see "Blog data model").
- **Portability:** no direct Supabase calls outside `lib/content`, `lib/storage` and `lib/supabase`. Files are referenced by `media:<id>` and go through a storage-provider module (see "Portability and lock-in").

## Architecture

```
Browser ──(public pages)──► Next.js server components
                              └─ lib/content/*  ("use cache" + cacheTag, anon client, RLS: read published)
Admin ──(/admin, Supabase session)──► Server Actions ── writes (RLS: admin only) ──► Postgres
                                         └─ updateTag(...) → public pages refresh
Admin browser ──(upload, RLS: admin only)──► Supabase Storage bucket "media" ─► row in `media` table
```

- **Reads** go through a cookie-less Supabase client that uses the publishable key. This is required because `"use cache"` functions can't read cookies. RLS only exposes published content to this client. Public pages stay static or partially prerendered and fast.
- **Layering rule:** pages and components never import `@supabase/*`. They call `lib/content/*` for data and `lib/storage/*` for files. These modules, plus `lib/supabase/*`, are the only places that know Supabase exists.
- **Writes** happen only in Server Actions under `/admin`, using the cookie-based server client (`lib/supabase/server.ts`). The real guarantee is RLS: only the admin role can write. After each save the action calls `updateTag()`, so changes appear immediately (Next 16.5 API: `updateTag` in Server Actions, `revalidateTag(tag, 'max')` elsewhere).

## Data model (SQL migrations in `supabase/migrations/`)

| Table | Key columns | Replaces |
|---|---|---|
| `media` | `id`, `provider` (`supabase`/`s3`/`external`), `bucket`, `path`, `external_url` (legacy Cloudinary / `public/`), `alt`, `caption`, `width`, `height`, `mime`, `size`, `checksum`, `created_at` | Registry of every image and file. Content refers to files only as `media:<id>`. `provider` + `lib/storage` decide the URL, so files can move between providers without editing content. |
| `profile` (single row) | `name`, `designation`, `avatar_id`/`avatar_small_id` → media, `email`, `phone`, `address`, `about_title`, `about_md` (Markdown text), `current_project`, `current_project_url`, `resume_id` → media, `socials` jsonb, `seo` jsonb | `userData` top-level fields, `about`, `SEO`, `socialLinks`, `resumeUrl` |
| `experiences`, `projects`, `skills` + CV tables | See **CV data model** below | `experience[]`, `projects[]`, `selectedProjects[]`, the tech-stack list in `components/tech-stack-thumbnail.tsx` |
| `posts` + blog tables | See **Blog data model** below | `public/posts/*.mdx` |

### Blog data model

**`posts`**

| Column | Purpose |
| --- | --- |
| `id`, `slug` (unique) | URL `/articles/<slug>`. Changing a slug records the old one in `post_slug_redirects` |
| `title`, `subtitle`, `excerpt` | Feed card and meta description. If `excerpt` is empty, it's generated from the first paragraph on save |
| `body_md` | Markdown + directives, the source of truth (see Phase 4) |
| `cover_id` → media, `cover_alt` | Header image and feed thumbnail |
| `og_image_id` → media (optional) | Social card. If empty, a card is generated with `opengraph-image.tsx` (title + cover) |
| `status` (`draft`/`scheduled`/`published`/`archived`) | `scheduled` = published with a future `published_at`. `archived` = hidden from feeds but still reachable by URL (with a banner) |
| `published_at`, `content_updated_at`, `created_at`, `updated_at` | `content_updated_at` changes only on real body edits and shows as "Updated on …". `updated_at` changes on every save |
| `reading_time_min`, `word_count` | Computed on save from `body_md` |
| `is_featured`, `featured_rank` | Pinned at the top of the feed / on the home page |
| `series_id` → series, `series_order` | Multi-part posts with "Part 2 of 4" and previous/next links |
| `show_toc` | Table of contents built from the headings (not stored) |
| `canonical_url` | For cross-posts (dev.to, Medium, Hashnode): this is where search engines should send credit |
| `seo_title`, `seo_description`, `noindex` | Overrides for search engines |
| `show_on_cv` | Listed under "Publications" on the CV |
| `has_mermaid`, `has_code` | Computed on save, so pages only load the Mermaid script and copy-button code when needed |
| `search` (generated `tsvector` over title, subtitle, excerpt, body + GIN index) | Postgres full-text search, free-plan friendly |

**Related tables**

| Table | Key columns | Purpose |
| --- | --- | --- |
| `tags` (shared) | `group = topic` rows | Blog topics share the `tags` table with skills, so a post tagged `backend` connects to backend skills |
| `post_tags` | `post_id`, `tag_id`, `sort_order` | Topics on a post; tag pages `/articles/tags/<tag>` |
| `post_skills` | `post_id`, `skill_id` | Links articles to skills, for "articles about PostgreSQL" and evidence in the CV |
| `series` | `slug`, `title`, `description_md`, `cover_id` | Series pages `/articles/series/<slug>` |
| `post_slug_redirects` | `old_slug` (unique), `post_id` | Old URLs answer with a permanent redirect (308) instead of a 404 |
| `post_revisions` | `post_id`, `title`, `body_md`, `created_at`, `note` | Snapshot on every publish and manual save; view or restore older versions in the admin. A retention limit keeps the newest N |

**Feed features (Phase 4)**
- **Articles page:** featured posts first, then published posts grouped by year (reuses `ArticleList.groupByYear`), with cover, reading time, topics and date on each card. Includes topic and series filters, and pagination or "load more" once there are more than about 20 posts.
- **Post page:** reading time, published and "updated" dates, topics, series navigation, table of contents, previous/next post, and **related posts** (most shared topics, then skills, then most recent).
- **Search:** `/articles?q=` using the `search` column.
- **Syndication:**
  - Feeds at `/feed.xml` (RSS) and `/feed.json` (JSON Feed), with the full rendered body, built from the same renderer.
  - `app/sitemap.ts` replaces the stale `public/sitemap.xml` and `utils/generateSiteMap.js`, which targets the old `pages/` directory. `app/robots.ts` is generated from code too.
  - Article pages get JSON-LD `BlogPosting` structured data.
- **Scheduled publishing:** RLS and the read layer show a post only when `status in (published, scheduled)` and `published_at <= now()`.
  - Cached pages don't notice the time passing on their own. So the daily GitHub Action, or an hourly one if needed, calls a secret-protected `/api/revalidate` route that runs `revalidateTag('posts', 'max')`.
  - Publishing in the admin refreshes immediately with `updateTag`.
- **Later, not planned now:** view counts (an RPC with rate limiting, or Vercel Analytics), comments (giscus, using GitHub Discussions), newsletter.

### CV data model

**Goal:** store career data as small, tagged facts. The website, the full CV, a "backend / frontend / full-stack" lens, and later a CV tailored to a job description are all **views over the same facts**. Nothing is written twice.

**Organisations and roles**

| Table | Key columns | Notes |
| --- | --- | --- |
| `organizations` | `name`, `url`, `logo_id` → media, `industry`, `location`, `description_md` | One row per company or client, so several roles at the same company (for example a promotion) share it |
| `experiences` | `organization_id`, `title`, `employment_type` (`full_time`/`contract`/`freelance`/`internship`), `work_mode` (`remote`/`hybrid`/`onsite`), `location`, `start_date`, `end_date` (null = current), `summary_md`, `is_visible`, `sort_order` | One row per role. Dates have month precision, and duration is computed from them |
| `experience_highlights` | `experience_id`, `text_md`, `metric` (e.g. `90%`, optional), `impact` (`cost`/`revenue`/`performance`/`scale`/`quality`/`team`/…), `priority` (1–5), `sort_order` | **The unit a CV variant chooses from:** one achievement or responsibility per row (the current `desc` paragraphs get split into these) |

**Skills and tags**

| Table | Key columns | Notes |
| --- | --- | --- |
| `skills` | `name`, `slug`, `kind` (`technical`/`non_technical`), `aliases` text[] (e.g. `Postgres`, `PSQL`), `icon` (icon ref, see "Icons"), `proficiency` (1–5, optional), `show_in_tech_stack`, `sort_order` | One catalogue for every skill, technical and non-technical. It replaces the `tech_stack` table: the site's tech stack is the skills with `show_in_tech_stack`. `aliases` help match job descriptions |
| `tags` | `name`, `slug`, `group` (`domain`/`category`) | Domains: `frontend`, `backend`, `data`, `devops`, `cloud`, `mobile`, `ai-ml`, `testing`, `security`. Categories: `language`, `framework`, `database`, `tool`, `practice`, `leadership`, `communication`, … You can add more |
| `skill_tags` | `skill_id`, `tag_id` | Many-to-many. Example: PostgreSQL → backend, data, database |
| `experience_skills` | `experience_id`, `skill_id`, `note` | Skills used in each role, technical and non-technical. "Years of X" is computed from role dates |
| `highlight_skills` | `highlight_id`, `skill_id` | Which skills an achievement shows. Highlights inherit domains through their skills |

**Other CV sections** (names follow the JSON Resume standard)

| Table | Key columns |
| --- | --- |
| `projects` | `title`, `url`, `repo_url`, `image_id` → media, `summary_md`, `role`, `start_date`, `end_date`, `is_featured`, `sort_order`, plus `project_skills` (`project_id`, `skill_id`) and `project_highlights` |
| `education` | `institution`, `area`, `study_type`, `start_date`, `end_date`, `score`, `courses` text[] |
| `certifications` | `name`, `issuer`, `date`, `url`, `credential_id` |
| `awards` | `title`, `awarder`, `date`, `summary_md` |
| `languages` | `language`, `fluency` |
| `volunteering` | `organization`, `position`, `start_date`, `end_date`, `summary_md` |
| Publications | Come from `posts`, with a "show on CV" flag on the post |

**Lenses (role-focused CV views)**

| Table | Key columns | Notes |
| --- | --- | --- |
| `cv_lenses` | `slug` (`fullstack`/`backend`/`frontend`/…), `title` (headline, e.g. "Backend Engineer"), `summary_md`, `is_default` | A preset view. The summary and headline are written per lens |
| `cv_lens_weights` | `lens_id`, `tag_id`, `weight` | Example: backend lens = backend 1.0, data 0.7, devops 0.5, frontend 0.1 |

- **Scoring:** a highlight's score = its `priority` × the sum of the lens weights for the domain tags of its skills.
- **Variant:** a lens view orders and filters highlights, skills and projects by score. A role is kept if any of its highlights score above the cut-off.
- This is deterministic and needs no AI.

**Saved variants** (used by the job-description feature later)

| Table | Key columns |
| --- | --- |
| `cv_variants` | `name`, `lens_id` (optional), `job_title`, `company`, `job_description` text, `requirements` jsonb (extracted), `selection` jsonb (chosen item ids + order), `overrides` jsonb (rewritten summary or bullets), `created_at`, `model` (if AI was used) |

- Every saved variant can be re-rendered and compared with the job description later.
- Overrides may only **rephrase** stored facts, never invent new ones (see Phase 8).

**Interoperability:** a `lib/cv/to-json-resume.ts` mapper exports any variant as **JSON Resume** (jsonresume.org), the open CV schema. This gives free access to existing themes and tools, and a clean, structured input for AI features.

**Security (RLS)**
- `is_admin()` SQL function: `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'`. Set the role once on your user. `app_metadata` can't be edited by the user.
- Public `select`: every table, except `posts`, which is limited to `status = 'published'`.
- Admin: full CRUD.
- Storage bucket `media`: public read; insert/update/delete only when `is_admin()`. Restrict mime types (images, PDF) and file size. Folder convention: `posts/<slug>/…`, `projects/…`, `profile/…`, `resume/…`.
- Turn off public sign-ups in Supabase Auth, and remove the starter's `/auth/sign-up` pages.

**Types:** generate TS types with `supabase gen types typescript` into `lib/supabase/database.types.ts`, and pass them to the clients.

## Phases (each phase is its own PR)

### Step 0: Branch + written plan (before any code changes)
- Create branch `feat/supabase-cms` from an up-to-date `main`. All later edits happen on this branch, or on per-phase branches cut from it, never directly on `main`.
- Copy this plan into the repo as `CMS_PLAN.md`, with a status per phase and a progress log, in the same style as `DEPENDENCY_UPGRADE_STATE.md`.
- Commit it as the branch's first commit (`docs(cms): add Supabase CMS plan`).
- Stop for review of `CMS_PLAN.md` before Phase 1 starts.

### Phase 1: Foundation
- Add the Supabase CLI as a dev dependency and run `supabase init`. Migrations and `seed.sql` live in the repo. Develop locally with `supabase start` (needs Docker).
- Create **all** tables, including the CV data model, so Phase 2 seeds roles, highlights and skills straight into their final shape. Also create `is_admin()`, RLS policies and the storage bucket and policies listed above.
- Generate types. Add `lib/supabase/public.ts`, a cookie-less read client.
- Add `lib/storage/`: a `StorageProvider` interface (`upload`, `remove`, `publicUrl`, `createSignedUploadUrl`) with a `supabase` implementation and an `external` (read-only URL) implementation, plus `mediaUrl(media)` that dispatches on `media.provider`. An `s3` implementation (AWS SDK) can be added later without touching content.
- Vercel: connect the Supabase Vercel integration (or set the env vars by hand) for Production and Preview. Add `SUPABASE_SECRET_KEY` as a **server-only** env var; it's used only to read drafts in draft mode.
- `next.config.ts`: add the Supabase Storage host (`<ref>.supabase.co/storage/v1/object/public/**`) to `images.remotePatterns`. Keep Cloudinary.

**Phase 1 implementation notes**
- **Schema additions beyond the plan:**
  - `profile_private` (admin-only phone and address). The phone was previously shipped to every visitor inside the client JS bundle.
  - `social_links` table, instead of jsonb.
  - `project_highlights`.
  - `profile.resume_url` for the current Google Drive link.
- **Storage:** the "external" provider is handled inside `mediaUrl()` rather than as a separate provider object, because external files are read-only.
- **Cloudinary:** `next.config.ts` keeps the Cloudinary pattern until Phase 5.
- **Local Supabase config:** sign-ups are off. Production must be switched off in the dashboard (Authentication → Sign In / Providers → "Allow new users to sign up").

### Phase 2: Read layer + seed (site renders from the DB, no visible change)
- One-off seed script `scripts/seed-from-data.ts` copies `lib/data/data.ts` into the tables. Media rows get `external_url` pointing at the existing Cloudinary and `public/` URLs.
- `lib/content/{profile,projects,experience,tech-stack,posts}.ts`: typed getters using `"use cache"`, `cacheTag(...)` (e.g. `profile`, `projects`, `posts`, `post:<slug>`) and `cacheLife('max')`. URLs come from `mediaUrl()` in `lib/storage` (Phase 1).
- Switch every `data.ts` consumer to use these getters. Server components fetch the data and pass it as props to the 4 client components (`about-me`, `selected-projects`, `latest-code`, `navbar`). Also update `app/layout.tsx` metadata and `seo-provider`.
- **Done when:** production HTML for all routes is the same as before (the same before/after diff method used in the dependency upgrade).
- **Implementation notes (2026-12-05):**
  - Seed: `pnpm db:seed` (`scripts/seed-from-data.mts`), idempotent, guarded like `set-admin`. Images are `external` media rows with their current Cloudinary or `/img` URLs.
  - Migration `20261206120000_project_cover.sql` adds `projects.cover_image_id`: the home page's featured cards use different images from `/projects`. Featured = `is_featured`; `selectedProjects` was merged into `projects` by link.
  - Read layer `lib/content/{profile,projects,experience,tech-stack}.ts`: `"use cache"` + `cacheTag` (`profile`, `social-links`, `projects`, `experiences`, `skills`) + `cacheLife("max")`. `getProfile()` throws if the row is missing, so a build against an unseeded database fails instead of shipping an empty site.
  - Icons: `components/icons/ref-icon.tsx` maps `iconify:<set>:<name>` refs to the existing components; the tech stack list moved from code to `skills` (`show_in_tech_stack`).
  - Navbar, footer, about, projects and selected projects became server components; `toggle-theme-button` got its own `"use client"`. Phone and address are no longer in the client bundle.
  - HTML diff vs. the pre-change build: identical on every route except two intended changes on `/`: the "Nexter" card now uses the project's title "Nexter UI", and the Mallbly card link is fixed (it had literal quotes in `data.ts`).
  - Cached pages now show `30d / 1y` (revalidate / expire) in the build table, from `cacheLife("max")`; admin saves will call `updateTag` (Phase 3).
  - Deferred to Phase 7: splitting role descriptions into `experience_highlights` and linking skills/tags. Experience `end_date` is empty (data.ts only has start years); fix real dates in the admin.
  - Not yet migrated: `lib/data/data.ts` stays as the seed source until Phase 6; the unused Pages-Router leftovers `seo-provider.tsx` / `custom-head.tsx` still import it.

### Phase S: Styling consolidation (decided; do before Phase 3, because the admin is built on these styles)

**Today's stack** has 9 styling pieces:

| Piece | Where it's used / problem |
| --- | --- |
| Tailwind 3 utilities | Most components |
| `@apply` classes in `styles/globals.css` | Site-wide component classes |
| CSS Modules | 1 file (`components/custom-pdf-viewer/style.module.css`) |
| shadcn/ui token classes | `bg-background`, `text-foreground`, … are used by `components/ui` and the auth pages, but **the tokens are never defined**: there are no CSS variables, and no `background`/`foreground`/`--radius` in the Tailwind config, so those components render with missing colours. `components.json` also points at a non-existent `app/globals.css`. |
| `styled-components` runtime | Pulled in only by `styled-icons` |
| `react-syntax-highlighter` | Inline JS style objects |
| `tailwindcss-animate` | Animation plugin |
| PostCSS + Autoprefixer | Build step |
| Class helpers | `clsx`, `tailwind-merge`, `cva` |

Other problems:
- Every colour is duplicated as a light/dark pair (`paragraph-text-color` / `d-paragraph-text-color`), so every element needs two classes.
- There are also 3 icon libraries.
- The Inter and Rubik fonts are declared but unused, and GT Pressura's CSS variable is never attached, so `font-special` silently falls back.

**Decision: Tailwind CSS v4 + CSS Modules (plain CSS by default, SCSS when wanted).**
- **Tailwind v4** for layout and utilities. Its config is CSS-first (`@theme` in `globals.css`), and every design token becomes a **CSS variable**.
  - Define each colour once, with a `.dark` override. Then `text-paragraph` works in both themes, and the `d-*` duplicates go away.
  - shadcn's tokens (`--background`, `--foreground`, `--radius`, …) map onto the same palette, which fixes the broken `components/ui`.
  - Next 16.5 integrates it with `@tailwindcss/turbopack` (per the Next docs), so the PostCSS config and Autoprefixer are removed (v4 handles prefixing).
  - `tailwindcss-animate` is replaced by `tw-animate-css`.
  - `@tailwindcss/typography` (`prose`) styles rendered Markdown, which today is a no-op because the plugin was never installed.
- **CSS Modules** (`*.module.css`, or `*.module.scss` after `pnpm add -D sass`, which Next supports out of the box) for anything you'd rather write as real CSS: complex selectors, article typography, animations. They are scoped per component, have no runtime cost, and can be mixed with utilities freely.
  - Plain `.module.css` can use Tailwind's `@apply`/`theme()` through `@reference "…/globals.css"`.
  - `.module.scss` files are compiled by Sass, not Tailwind. They use the same tokens through `var(--color-…)` but can't use `@apply`.
  - Modern CSS already has nesting and variables, so SCSS is mainly needed for mixins and loops.
- **Kept as helpers, not styling technologies:** `clsx` + `tailwind-merge` (the `cn()` helper) and `cva` (shadcn variants).
- **Removed:** `styled-components`/`styled-icons` (via Icons), `react-syntax-highlighter` (via Shiki), `tailwindcss-animate`, `autoprefixer`, `postcss.config.mjs`, the `styled-components>postcss` override, `@heroicons/react` (lucide covers UI icons), and the unused Inter/Rubik fonts. Also fix the GT Pressura variable, or drop that font.
- **Verify:** compare screenshots of every route in light and dark mode before and after (headless Chrome). Production HTML structure should be unchanged apart from class names.
- This replaces the deferred "Tailwind 4" item in `DEPENDENCY_UPGRADE_STATE.md` Phase 5.
- **Implementation notes (2026-12-07):**
  - Pixel parity was explicitly not a goal (a UI revamp is coming); the aim was a maintainable setup and fewer dependencies. Screenshots of 14 routes × light/dark × desktop/mobile were compared only as a sanity check.
  - Done: Tailwind 4.3 via `@tailwindcss/turbopack`; theme, breakpoints, fonts, animation and custom grids in `styles/globals.css`; colours as `--site-*` variables with a `.dark` override (the `d-*` pairs are gone); shadcn tokens defined (fixes the uncoloured auth buttons; `rounded-md` labels now round); v3 defaults kept for placeholder colour and button cursor; palette colours in use pinned to v3 hex.
  - Removed: `tailwind.config.ts`, `postcss.config.mjs`, `postcss`, `autoprefixer`, `tailwindcss-animate`, `styled-icons` (and the `styled-components` runtime + its pnpm override), `@heroicons/react`, Inter, Rubik and the GT Pressura **trial** font. `fonts.ts` moved out of `public/` to `lib/fonts.ts`.
  - Added: `tw-animate-css`; IBM Plex Mono for `font-special` (it silently fell back to the browser monospace before); `@iconify/utils` + `@iconify-json/{simple-icons,bxl}` so `ref-icon.tsx` renders CMS icon refs server-side (no client JS).
  - Data: Simple Icons dropped its Java logo, so `20261207120000_java_icon.sql` repoints `iconify:simple-icons:java` → `iconify:bxl:java`.
  - Deferred to Phase 4: `react-syntax-highlighter` → Shiki and `@tailwindcss/typography` (article pages already carry an inert `prose` class; enabling it would restyle them before the renderer rewrite).

### Phase 3: Admin area

Delivered in slices, one PR each:
- **3a (done locally, branch `feat/cms-3a-admin-profile`):** admin shell, dashboard, Profile & About (incl. private details), SEO, social links. No migration.
  - Gate, layer 1: `lib/supabase/proxy.ts`. Signed-out → `/auth/login?next=<path>`; signed in without `app_metadata.role = admin` → rewrite to the 404 page (real 404 status).
  - Gate, layer 2: `lib/admin/auth.ts`. `requireAdmin()` (pages, behind the layout's `<Suspense>`, `notFound()` otherwise) and `adminClient()` (Server Actions, throws). Layer 3 is RLS.
  - Data: `lib/admin/*` only (pages never import `@supabase/*`). Forms: `components/admin/action-form.tsx` (`useActionState`) + `fields.tsx`; zod 4 schemas in `lib/admin/schemas.ts`; actions in `app/admin/actions.ts` call `updateTag` with the tags in `lib/content`.
  - Supabase silently filters an UPDATE that RLS denies (no error, 0 rows): the end-to-end test checks the stored value, not the success message.
- **3a** merged in PR #26.
- **3b (done locally, branch `feat/cms-3b-admin-content`, stacked on 3a):** projects, experience, skills. No migration.
  - Lists: `components/admin/sortable-list.tsx`. Drag and drop (native HTML5, no new dependency) plus up/down buttons for the keyboard; the order saves on drop (`writeOrder` rewrites `sort_order` 0..n and refuses a stale list). Inline toggles: featured/visible, visible, tech stack.
  - Projects: create (added last), edit, delete; image and cover picked from existing media (`components/admin/media-select.tsx`, with preview).
  - Experience: create (added first) with an existing or new organisation (reused by name); organisation details; highlights add/edit/delete. Deleting a role removes its organisation when no other role uses it.
  - Skills: create, edit, delete; aliases; icon picker (`components/admin/icon-picker.tsx`) searches the installed Iconify sets through a Server Action, so the sets never ship to the browser. Results are debounced and stale responses are dropped.
  - Not here: skill tags (the `tags` table is empty; tags arrive with Topics in 3d), experience ↔ skill links and full CV editing (Phase 7), uploads (3c).
  - Unknown ids render the 404 page with status 200 + `noindex` (`notFound()` runs in the streamed part; known Cache Components behaviour). Admin-only, so acceptable.
- **3c (done locally, branch `feat/cms-3c-media`, stacked on 3b):** media library at `/admin/media`. No migration.
  - Upload: `components/admin/media-uploader.tsx`. Pick or drop files; each needs alt text (pre-filled from the file name). Type and size are checked in the browser against `lib/storage/limits.ts` (mirrors the bucket). The file goes from the browser straight to Storage (`lib/storage/browser.ts`, the admin's session, storage RLS), avoiding Vercel's 4.5 MB request limit. Path: `library/<yyyy>/<mm>/<random>-<name>.<ext>`.
  - Then `registerUploadAction` inserts the `media` row. Type and size come from Storage (`info()`), not the browser; dimensions come from the browser. If that fails, the uploaded file is removed.
  - Library grid (source, dimensions, usage count) and a detail page (preview, facts, copy `media:<id>` / URL, alt text and caption, where it is used, delete).
  - In-use check (`lib/admin/media.ts` `collectUses`): every foreign key to `media` plus `media:<id>` references in post bodies and skill/social-link icons. Delete is refused while anything uses the file (button disabled and checked again on the server). Row first, then the Storage object; external (Cloudinary) rows are only unregistered.
  - `supabase/tests/database/media.test.sql` fails if a new column references `media` (update `collectUses`) or if the bucket's size/type rules drift from `lib/storage/limits.ts`.
  - Profile & About gained a profile-picture picker (the large picture; the small one isn't shown anywhere yet). Every media picker links to the library.
  - Not here: moving Cloudinary files into Storage (Phase 5), image editing, `post_revisions` references (posts arrive in 3d).
- **3d:** posts, together with Phase 4 (MDXEditor).

- Add `/admin` to `PROTECTED_ROUTES` in `lib/supabase/proxy.ts`. `app/admin/layout.tsx` also checks `is_admin` on the server and calls `notFound()` for anyone else.
- Pages:
  - Dashboard
  - Posts: list with status filters (draft/scheduled/published/archived), create, edit (MDXEditor arrives in Phase 4), schedule, publish/unpublish, feature, revision history with restore
  - Topics (tags) and series
  - Profile & About
  - Experience (roles, highlights, skills; full CV editors in Phase 7)
  - Projects: drag to reorder, toggle "featured"
  - Skills (replaces "tech stack"): tags, aliases, icon picker, "show in tech stack"
  - Media library: upload, alt text and captions, list, delete with an in-use check (scans `media:` refs in posts and foreign keys)
- Forms use Server Actions with zod validation, and call `updateTag` after each write. The UI reuses `components/ui` (shadcn), adding form, textarea, dialog and table components as needed.
- Uploads go straight from the browser to Storage through `lib/storage` (Supabase provider, protected by RLS). The browser reads width and height, then a Server Action inserts the `media` row.

### Phase 4: Blog components, MDXEditor, feed + MDX migration

**Storage format:** posts are stored as Markdown (`posts.body_md`): CommonMark + GFM (tables, task lists, strikethrough, footnotes), plus **directives** (`:name[…]{…}`, `::name{…}`, `:::name{…}`) for custom components. Content is **data, never code**: no MDX compiling, so nothing in the database can run JavaScript. Markdown is portable, so moving to another editor or platform keeps the posts.

**Component registry:** every blog element lives in its own folder `lib/blog/components/<name>/`:

| File | Purpose |
| --- | --- |
| `schema.ts` | zod schema of its attributes (e.g. `size: inline \| wide \| full`, `caption`) |
| `syntax.ts` | how it's written in Markdown: a standard element, a directive, or a code-fence language |
| `render.tsx` | server component that renders it on the site. **This is where you customise how an element looks or behaves** |
| `editor.tsx` | how it appears and is edited inside MDXEditor (directive or code-block editor descriptor) |
| `styles.module.css` | its styles (CSS Modules, from Phase S) |

The registry (`lib/blog/registry.ts`) drives everything from one list:
- the renderer's element → component map
- the sanitiser allow-list (unknown directives render as plain text, never as HTML)
- MDXEditor's "Insert" menu and directive descriptors
- the admin "Components" help page (generated from the schemas)

Adding a component means adding one folder.

**Initial components**

| Component | Markdown form | Notes |
| --- | --- | --- |
| Paragraph, heading, list, quote, link | Standard Markdown | Overrides the defaults; replaces `ArticleParagraph`, `ArticleHeader`, `ArticleBullet`, `ArticleOrderedList` |
| Image / figure | `![alt](media:<id> "caption")` or `::image{id=… caption="…" size=wide}` | `next/image` with the stored width and height |
| Highlight | `==text==` or `:highlight[text]{color=yellow}` | Replaces `ArticleHighlight` |
| Code block | ` ```ts title="api.ts" {3-5} showLineNumbers ` | **Shiki** on the server with light/dark themes, a copy button (small client island), line highlights. Replaces `react-syntax-highlighter` |
| Mermaid | ` ```mermaid ` | `<Mermaid>` client component, loaded lazily only when `has_mermaid`; re-themes on light/dark; source kept in `<pre>` for no-JS and search engines. Live preview in the editor |
| Diagram | `::diagram{src=media:<id> caption="…"}` | Stored drawing, e.g. Excalidraw `.excalidraw` + exported SVG in Storage |
| Table | GFM table | Responsive wrapper with horizontal scroll; optional `:::table{caption="…"}` |
| Callout | `:::callout{type=note\|tip\|warning\|danger title="…"}` | Admonition box |
| Embed | `::youtube{id=…}`, `::embed{url=…}` | Privacy-friendly lite embeds |
| Maths (optional) | `$…$`, `$$…$$` | KaTeX rendered on the server |

**Rendering pipeline (server):**
1. `remark-parse` → `remark-gfm` → `remark-directive`
2. A registry plugin validates each directive's attributes with its schema
3. `remark-rehype` → `rehype-sanitize` (registry allow-list) → Shiki
4. `hast-util-to-jsx-runtime` with the registry's component map
5. On save, the same pipeline computes `reading_time_min`, `word_count`, `has_mermaid`, `has_code`, the default excerpt and the table of contents

**Editor: [MDXEditor](https://mdxeditor.dev)** (browser-only; loaded with `next/dynamic`, `ssr: false`):
- **Three views:** visual (WYSIWYG), Markdown source, and diff (compare with the last saved version). They switch without losing anything, because the stored format is Markdown.
- **Built-in plugins:** headings, lists, quotes, links, images, tables, code blocks (CodeMirror), thematic break, toolbar.
- **Registry components:** appear as directive descriptors, with visual editors where it helps (image picker from the media library, callout type selector, Mermaid code editor with live diagram preview).
- **Images:** pasted, dropped or picked images upload through `lib/storage` and are inserted as `media:<id>`. Posts never contain storage URLs, so changing provider never requires editing posts.
- **Preview:** a side-by-side or full "Preview" uses the real site renderer (a Server Action renders the Markdown), so what you see is exactly what ships.
- **Fallback:** if MDXEditor proves incompatible with React 19.3 / Next 16.5, the fallback is Tiptap with its Markdown extension behind the same registry (only the `editor.tsx` adapters change). **Check compatibility first, in a spike PR.**

**Pages:**
- `app/(home)/articles/[slug]/page.tsx` reads from `lib/content/posts.ts`. `generateStaticParams` returns the published slugs.
- Unknown slugs: check `post_slug_redirects` → `permanentRedirect()`, otherwise `notFound()`. A missing slug must still return a real 404.
- Plus the feed features in "Blog data model": the articles feed, tag and series pages, search, RSS/JSON feeds, sitemap, robots, JSON-LD and OG images.

**Draft previews:** a "Preview" button in the post editor calls a Route Handler (`app/api/draft/route.ts`). It checks `is_admin` with the cookie session, then calls `draftMode().enable()` and redirects to `/articles/<slug>`.
- In draft mode, `"use cache"` getters re-run on every request (Next 16.5 behaviour) and can read `draftMode().isEnabled`, but not cookies. So drafts are read with a server-only client using `SUPABASE_SECRET_KEY`, and only when draft mode is on.
- Only an admin can turn draft mode on, because the bypass cookie is set by the admin-checked route.
- A banner on the page shows "Draft preview" with an "Exit" link (`/api/draft/disable`). Unpublished slugs return 404 for everyone else.

**Migration:** `scripts/migrate-mdx-posts.ts` converts the 4 MDX posts and inserts them as published, keeping their original dates.

| MDX | Becomes |
| --- | --- |
| Front matter | Columns |
| `<ArticleParagraph>` | Plain paragraph |
| `<ArticleHeader>` | `##` |
| `list={[...]}` components | Markdown lists |
| `<ArticleHighlight>` | `==…==` |
| `<SyntaxHighlighter>` | Fenced code |
| `<ArticleImage>` | Images uploaded to Storage, with `media:` refs |
| Front-matter `tags` | `post_tags` |

Then compare screenshots before and after, and fix anything left over in the editor.

**Then remove** `public/posts`, `lib/posts.ts`, `next-mdx-remote`, `@next/mdx`, the MDX page extensions, `react-syntax-highlighter`, `public/sitemap.xml` and `utils/generateSiteMap.js`. Done: the MDX stack went in 4a; the MDX sources, `public/img/blog`, the migration script and `gray-matter` went in 4c, after the production import.

### Phase 5: Gradual Cloudinary → Storage migration
- A "Move to Storage" action, per item or for everything, in the media library. It downloads the `external_url` file, uploads it through `lib/storage` (provider `supabase`), sets `provider`/`path`/`checksum`, and clears `external_url`. Pages switch over automatically through `mediaUrl()`.
- Once no `external_url` points at Cloudinary, remove it from `remotePatterns`.

### Phase 7: CV from data (lenses)
- **Seed:** `scripts/seed-from-data.ts` (Phase 2) also creates organisations and roles from `experience[]`. Each `desc` is split into draft highlights, one per sentence, for you to curate in `/admin`. Skills and tags are created from the current tech-stack list and the bold terms in `about`.
- **Admin:**
  - Role editor with highlight list, skills picker and drag-to-reorder.
  - Skills catalogue with tags, aliases, icon picker and proficiency.
  - Tag manager.
  - Lens editor: weights per tag, with a live preview of the CV it produces.
  - Editors for education, certifications and the other CV sections.
- **`lib/cv/`:**
  - `build-cv.ts(lensOrVariant)` scores and selects items and returns one typed `Cv` object.
  - `to-json-resume.ts` exports it as JSON Resume.
- **Rendering:**
  - `/cv` (default lens) and `/cv/[lens]` (e.g. `/cv/backend`): print-ready HTML with a CSS print stylesheet (A4/Letter, no navigation). "Download PDF" uses the browser's print-to-PDF.
  - Optional server-side PDF later with `@react-pdf/renderer`, which works on Vercel and needs no headless browser. `react-pdf`, which only *views* PDFs, is no longer needed once the CV is generated.
  - `/cv.json` and `/cv/[lens].json` return the JSON Resume export.
- **Website reuse:** the `/work` and `/about` pages render from the same roles, highlights and skills. The tech-stack component reads the skills that have `show_in_tech_stack`.
- **Verify:**
  - Snapshot tests of `build-cv` output for each lens, with fixed seed data.
  - The `/cv` print output checked in headless Chrome (`--print-to-pdf`).
  - The JSON Resume output validated against the official schema.

### Phase 8: Job-description-tailored CV (AI, later)
1. Paste a job description in `/admin/cv/new`.
2. An LLM call with structured output extracts the requirements: required/nice-to-have skills, seniority, domain focus.
3. Requirements are matched to `skills` by slug and alias first, then by **pgvector** embeddings of skills and highlights. pgvector is available on Supabase Free, and the embeddings are computed when content is saved.
4. Highlights and projects are scored as in Phase 7, using weights derived from the job description instead of a lens.
5. Optionally, the LLM rewrites the summary and selected bullets to match the job's wording. **Guardrail:** it may only use stored facts and the ids it was given; every rewritten bullet keeps a link to its source highlight; numbers must match the stored `metric`.
6. Review and edit, then save as a `cv_variants` row, and render or export like Phase 7. Missing requirements are listed as a "gap report" so you can decide what to add.
- LLM provider and model are chosen when this is built (API key as a server-only Vercel env var). Keep the AI behind a small interface in `lib/cv/ai/` so the provider can be swapped.

### Phase 6: Cleanup and docs
- Delete `lib/data/data.ts` and the starter's demo pages (`/protected`, deploy button, sign-up).
- Update `README.md` and `CLAUDE.md`: content model, admin, migrations workflow, backups.

## Files: main changes / new files
- New: `supabase/` (config, migrations, seed), `lib/supabase/public.ts`, `lib/supabase/database.types.ts`, `lib/content/*`, `app/admin/**`, `components/editor/*` (MDXEditor wrapper), `lib/blog/*` (component registry + renderer pipeline), `lib/storage/*` (storage providers), `scripts/*`
- Changed: `lib/supabase/proxy.ts` (`PROTECTED_ROUTES`), `next.config.ts` (`remotePatterns`), `app/(home)/articles/[slug]/page.tsx` and `mdx.tsx` (replaced by a renderer), the 10 consumers of `data.ts`, `app/layout.tsx`
- Reused: `lib/supabase/{server,client}.ts`, `components/ui/*`, `app/(home)/articles/components/*` (become the renderer targets), `ArticleList` in `app/(home)/articles/articles.ts`

## Database workflow and production safety

- **Development uses the local stack.** `.env.development.local` points `pnpm dev` at it. Builds and production keep `.env.local`.
- **Write scripts need confirmation for production:** `--production` plus the project ref (`scripts/lib/target.mts`).
- **Production schema changes only through `supabase db push --remote`,** after a dry-run in the PR and a backup dump, and only with explicit approval.
- **Order:** push migrations just before merging the code that needs them. Breaking changes use expand → contract.
- Full procedure: `CLAUDE.md` "Database workflow".
- **Later options:** a staging project (the Free plan allows two active projects), and a GitHub Action that runs `db test` and posts the dry-run on PRs.

## Verification (every phase)
- `pnpm exec tsc --noEmit`, `pnpm check`, `pnpm build`, then `next start` on a spare port and `curl` all routes (status codes and 404s).
- **RLS tests** (SQL or a small script against local Supabase):
  - The anon client can't insert, update or delete in any table or the bucket.
  - The anon client can't read draft posts.
  - A non-admin signed-in user can't write.
  - The admin can do everything.
- **Phase 2:** production HTML of every route matches the pre-change build.
- **Phase 3/4:** in a browser, log in → edit a Markdown post (code block + Mermaid diagram) → preview as draft → publish → the public page updates without a redeploy. Upload an image → it renders via `next/image`. Check there are no hydration errors on article pages.
- **Phase 4:** the 4 migrated articles look the same as their MDX versions (screenshot comparison with headless Chrome).

## Icons (decided)

A hybrid approach. The CMS stores *which* icon each item uses; the code provides *how* icons render.
- `skills.icon` (and later `socials`, organisation logos, etc.) stores an icon reference string:
  - `iconify:<set>:<name>` (e.g. `iconify:simple-icons:postgresql`), resolved on the server from a bundled Iconify icon set (`@iconify-json/simple-icons` + `@iconify/utils`). The icon renders as inline SVG using `currentColor`, so it follows light/dark mode.
  - `media:<uuid>`: an uploaded SVG or PNG in Storage, for logos that aren't in any set. Render it with `<img>`, never inline, so scripts inside an SVG can't run. Only admins can upload.
- The admin form has a searchable icon picker with a live preview, plus an upload fallback.
- This replaces `styled-icons`, its only user being `components/tech-stack-thumbnail.tsx`. That also drops `styled-components`, a CSS-in-JS runtime the site otherwise doesn't use, and the `styled-components>postcss` override in `package.json`.

## Portability and lock-in

**Supabase: low to medium lock-in, kept low by design**

| Part | Lock-in | Safeguard |
| --- | --- | --- |
| Database | Low: standard Postgres | SQL migrations in the repo; daily `pg_dump`; restorable to any Postgres (Neon, RDS, Cloud SQL, self-hosted) |
| RLS policies | Low–medium: they use `auth.jwt()` | All admin checks go through one `is_admin()` function, so a move rewrites one function |
| Query code | Medium: `supabase-js` (PostgREST) | Layering rule: only `lib/content/*` queries, so a move (e.g. to Drizzle + a connection string) rewrites one folder |
| Auth | Low for a single admin | Recreate one user in another provider (Auth.js, Better Auth, Clerk) and swap the proxy and login code |
| Storage | Low | `media:<id>` refs + the `lib/storage` provider interface. See "Storage" below |
| Hosted extras | None used | No Edge Functions, database webhooks or image transforms |

**Storage**
- Supabase Storage = an open-source Storage API in front of S3-compatible object storage (on hosted Supabase, an AWS S3 bucket in **Supabase's** account). File metadata lives in Postgres (`storage.objects`), and access rules are RLS policies on it.
- Supabase also exposes an **S3-compatible endpoint** with access keys, so the AWS CLI/SDK, rclone and Cyberduck can manage the files today. Your own AWS console can't see them, because the bucket isn't yours.
- **To move to your own S3 or R2:**
  1. `rclone sync` from the Supabase S3 endpoint to your bucket.
  2. Enable the `s3` provider in `lib/storage`.
  3. Update `media.provider`.

  No content changes. Admin uploads then use short-lived presigned URLs from a Server Action instead of Storage RLS. Self-hosted Supabase can also store files in your own S3 bucket.

**Next.js hosting: not locked to Vercel**
- Next.js is MIT-licensed. Per the bundled docs:
  - Docker / `next start` supports all features.
  - Verified adapters exist for Vercel and Bun; Cloudflare and Netlify have adapters in progress.
  - Amplify, Firebase, Deno, Netlify and Cloudflare have their own integrations.
- **Off Vercel:**
  - Image optimisation works with `next start` and no configuration.
  - The `"use cache"` and tag cache work automatically on a single instance with persistent disk. Several instances or serverless hosting need a shared cache (`cacheHandlers`, e.g. Redis), one shared Server Actions encryption key, and the same build ID.
- **Plan choices that keep us portable:** scheduled jobs run in GitHub Actions (not Vercel Cron); no Vercel-only APIs; feeds, sitemap and OG images use standard Next.js features.

## Risks and notes
- **Builds now depend on Supabase:** env vars must be set wherever the site builds. If Supabase is down at build time, the build fails.
- **Free-plan limits** (check current numbers on supabase.com/pricing):
  - No automatic backups or point-in-time recovery. **Mitigation:** a daily GitHub Action runs `supabase db dump` (schema + data) and syncs the `media` bucket, keeping the dumps as workflow artifacts or in a private repo. The same job also keeps the project active, because free projects are **paused after about a week with no activity**.
  - No image transforms: `next/image` on Vercel handles resizing. Vercel's free tier has its own image-optimization quota, so watch it.
  - Small database, storage and per-file size limits: plenty for a portfolio, but upload-size checks in the admin should match them.
- **Package checks:** check that MDXEditor, the unified/remark/rehype packages, Shiki, Mermaid and the Iconify packages and `@supabase/ssr` work with React 19.3 / Next 16.5 before Phase 4. Read the Next docs for any API before using it (`AGENTS.md`).

## Open questions
None blocking. Phase 8 (AI) needs an LLM provider and model chosen when it starts.

## Progress log

| Date | Phase | Change | Verify |
| --- | --- | --- | --- |
| 2026-12-05 | 0 | Branch created, plan written | — |
| 2026-12-05 | 0 | Recorded decisions: Vercel, Supabase Free, draft previews; icon approach proposed | — |
| 2026-12-05 | 0 | Icon approach decided; posts switched to Markdown (Shiki, Mermaid); styling consolidation proposed (Phase S) | — |
| 2026-12-05 | 0 | Styling decided: Tailwind v4 + CSS Modules | — |
| 2026-12-05 | 0 | Blog component registry + MDXEditor; blog data model (series, scheduling, redirects, revisions, search, feeds); portability section, `lib/storage` providers | — |
| 2026-12-05 | 1 | Supabase CLI 3.5.0 + `supabase/` (config, 5 migrations: core, cv, blog, rls, storage); `is_admin()`; RLS on all 29 tables; `media` bucket (20 MiB, images + PDF); typed clients; `lib/supabase/public.ts`; `lib/storage` (provider interface, Supabase provider, `mediaUrl`, `media:` refs); Storage host in `images.remotePatterns`; `scripts/set-admin.mts`; `db:*` scripts | `db lint` clean · pgTAP 37/37 · API end-to-end 12/12 (anon / non-admin / admin, uploads, mime limits, public URL) · tsc ✅ · `pnpm check` 0 errors (42 known warnings) · build ✅ · routes unchanged |
| 2026-12-05 | 1 | Production-safety guards: `.env.development.local` → local stack for `pnpm dev`; `scripts/lib/target.mts` (`--production` + project-ref confirmation); `tsconfig` now type-checks `scripts/*.mts`; database workflow documented | Next env loader: dev → `127.0.0.1:54321`, build → production ✅ · guard: 3 refusal cases exit 2, local allowed ✅ · fresh reset → db lint clean, pgTAP 37/37, API 12/12 ✅ · local sign-up rejected after restart ✅ · tsc ✅ · check 0 errors ✅ · build (production storage host, local IPs off) ✅ · routes unchanged ✅ |
| 2026-12-05 | 1 | Production: backup taken (`backups/20261205-203716-prod-*.sql`, project was empty apart from Supabase's `rls_auto_enable()` event trigger); `db push --remote` applied the 5 migrations | `migration list --remote` matches local ✅ · `db lint --remote` clean ✅ · public-key probes: profile/posts readable (empty), `profile_private` read and tag insert refused (42501), upload to `media` refused by RLS, bucket exists ✅ |
| 2026-12-05 | 2 | Read layer, seed script, `cover_image_id` migration, consumers switched | local: `db:test` 37/37 ✅ · seed twice, no duplicates ✅ · build against local stack ✅ · HTML identical to baseline on 7/8 routes, `/` differs only by the two intended fixes ✅ · 404s and `/protected` redirect unchanged ✅ · no phone/address in client JS ✅ |
| 2026-12-05 | 2 | Production: backup `backups/20261205-211345-prod-*.sql`; `db push --remote --yes` applied `20261206120000_project_cover.sql` (a first push without `--yes` stopped silently at the prompt) | `migration list --remote` 6/6 matched ✅ · `db lint --remote` clean ✅ · `projects.cover_image_id` readable with the public key ✅ · **seed pending** |
| 2026-12-05 | 2 | Production seed failed with 42501 on `public.media`: hosted projects no longer grant Data API roles table privileges by default, and Phase 1 only granted anon/authenticated. Backup `backups/20261205-212200-prod-*.sql`; applied `20261206130000_service_role_grants.sql`; added a pgTAP check | `migration list --remote` 7/7 ✅ · `db lint --remote` clean ✅ · dump shows `GRANT ALL ON public.media TO service_role` ✅ · seed: re-run by owner |
| 2026-12-06 | 2 | Hero heading (`profile.headline`) and site SEO (`profile.seo`: title, description, keywords, base URL, og:site_name/type, twitter site/creator) read from the database. Data migration `20261206140000_profile_headline_seo.sql` fills the headline and converts keywords to the live array only where still in seeded shape. Seed is now insert-only by default (`--overwrite` to reset) after it was found it would undo dashboard edits | local: hero `<h1>` identical to live ✅ · head identical except 4 added og/twitter tags ✅ · migration keeps edited values on re-run ✅ · seed keeps an edited designation ✅ · `db:test` 38/38 ✅ |
| 2026-12-06 | 2 | Production: backup `backups/20261205-215526-prod-*.sql`; applied `20261206140000_profile_headline_seo.sql` | `migration list --remote` 8/8 ✅ · `db lint --remote` clean ✅ · public read: headline set, keywords array, edited designation kept ✅ |
| 2026-12-07 | S | Tailwind v4 + CSS Modules setup, token consolidation, icon/font/dependency cleanup | `tsc` ✅ · `pnpm check` 0 errors ✅ · build against local stack ✅ · routes 200/404/307 unchanged ✅ · screenshot sanity pass (articles/home/projects/work within ~1%; auth pages intentionally restyled by the shadcn tokens) ✅ · `db:test` ✅ |
| 2026-12-07 | S | Production: backup `backups/20261205-223711-prod-*.sql`; applied `20261207120000_java_icon.sql` | `migration list --remote` 9/9 ✅ · `db lint --remote` clean ✅ · public read: Java skill → `iconify:bxl:java` ✅ |
| 2026-12-07 | 3a | Admin shell + dashboard, Profile & About, private details, SEO, social links; proxy admin gate (404 for non-admins), `?next=` after login; zod 4, `server-only` | `tsc` ✅ · `pnpm check` 0 errors ✅ · build against local stack ✅ (admin routes partially prerendered) · browser e2e 21/21: signed-out 307 → login, non-admin 404, admin saves appear on the public site without a rebuild (designation, `<title>`, social link add/delete), validation keeps input, duplicate network rejected, no console errors ✅ · public routes unchanged ✅ |
| 2026-12-07 | 3b | Projects (drag/arrow reorder, featured/visible toggles, media pickers), experience (roles, organisations, highlights), skills (icon picker, aliases, tech-stack toggle) | `tsc` ✅ · `pnpm check` 0 errors ✅ · build against local stack ✅ · browser e2e 33/33 (reorder by arrows and drag reflected on `/projects`; featured toggle on `/`; create/validate/duplicate/delete for projects, roles and skills; new organisation created once and removed with its last role; highlight add/edit/delete; icon search returns only current-query results) ✅ · 3a e2e 21/21 ✅ · row counts restored ✅ · public routes unchanged ✅ |
| 2026-12-07 | 3c | Media library: browser → Storage uploads with alt text, server-verified registration, library grid + detail (alt/caption, usage, copy ref/URL), delete with in-use check; profile-picture picker; drift tests | `db:test` 41 ✅ (new `media.test.sql`) · `tsc` ✅ · `pnpm check` 0 errors ✅ · build ✅ · e2e 25/25 (type/size rejected in the browser; empty alt blocked; PNG row has storage path, server-read type/size, 120×80; PDF without dimensions; public URL 200; picked in a project and as profile picture, visible on `/projects` and `/about`; delete blocked while used, then row and file removed) ✅ · tampered delete of an in-use file refused by the server ✅ · 3a 21/21, 3b 33/33 ✅ · public routes unchanged ✅ · found and fixed: a second file selection was ignored (live `FileList` read after the input was cleared) |
| 2026-12-07 | 4a | Markdown renderer: unified pipeline (GFM, directives, registry validation, sanitize allow-list, Shiki dual-theme code with title/line highlights/line numbers/copy), registry components `highlight`, `image` (media refs → next/image with stored size), `callout`; articles list + post page read `lib/content/posts` (cached, tags `posts` / `post:<slug>`), old slugs 308 via `post_slug_redirects`; `scripts/migrate-mdx-posts.mts` converts the 4 MDX posts (covers to Storage, tags as topics); MDX stack removed (`next-mdx-remote`, `@next/mdx`, `react-syntax-highlighter`, `lib/posts.ts`, Article* components) | `tsc` ✅ · `pnpm check` 0 errors, 37 warnings ✅ · build against local stack ✅ · migration re-run skips existing posts ✅ · `/articles` lists 4, each post 200, unknown slug 404, redirected slug 308 ✅ · screenshots match the live MDX pages (desktop + mobile, dark code block) ✅ · found and fixed: dates were formatted in the server's timezone (now UTC, as on Vercel) |
| 2026-12-06 | 4b | Admin posts: list with status filters, create, MDXEditor (visual / source / diff; highlight, callout and image directive editors; images uploaded or picked from the library as `media:` refs), publishing (draft / scheduled / published / archived, publish time in the browser's timezone), slug rename with redirect, excerpt and facts derived on save, topics (create inline), series with part number, SEO fields, revisions with restore (the first save also keeps the version it replaces), delete. Topics and Series pages. Draft preview (`/api/draft`, admin only; drafts read with the admin's own session). Scheduled posts: migration `post_schedule` adds `next_scheduled_post_at()`; post getters expire their cache at that time | `db:test` 46 ✅ (new `schedule.test.sql`) · `db:lint` ✅ · `tsc` ✅ · `pnpm check` 0 errors ✅ · build ✅ · e2e 50/50 (create/validate; editor text, highlight, callout, library image stored as Markdown; derived facts; topics; draft 404 publicly, anonymous `/api/draft` 404, preview banner + exit, bypass cookie alone reveals nothing; past schedule rejected; publish visible at once; rename 308; revisions + restore; series validation; scheduled post 404 then live at its time with no save; emoji/non-ASCII survive a save; Enter in editor fields doesn't save; delete) ✅ · 3a 21/21, 3b 33/33, 3c 25/25 ✅ · found and fixed: toolbar's view switch covered the last buttons (toolbar now wraps); inline highlight rendered as a block; badge `<div>` in `<p>` hydration error; Enter in the callout title saved the post; an image inside a paragraph rendered <figure> in <p> (images are now lifted out) |
| 2026-12-06 | 4c | Feed features: articles page with featured posts, topic chips, search (`/articles?q=`, Postgres `websearch` syntax; the full list is the prerendered fallback) and cards with cover/reading time/topics; topic pages `/articles/tags/<tag>` and series pages `/articles/series/<slug>` (404 when nothing live); post page with subtitle, reading time, "Updated" date (edits after publish day), topics, series box ("Part n of m"), table of contents (`show_toc`, 3+ headings; heading ids generated after sanitising), older/newer, related posts (shared topics, then newest), archived banner, JSON-LD `BlogPosting`, canonical URL; generated OG/Twitter cards per post (`og_image_id` overrides; covers only if PNG/JPEG); `/feed.xml` (RSS 2.0, `content:encoded`) and `/feed.json` (JSON Feed 1.1) with the full body as plain HTML (`lib/blog/html.ts`), advertised in `<head>`; `app/sitemap.ts` and `app/robots.ts` (all cached on the `posts`/`profile` tags). Cleanup: removed `public/posts`, `public/img/blog`, `scripts/migrate-mdx-posts.mts`, `gray-matter`, `public/sitemap.xml`, `public/robots.txt`, `utils/generateSiteMap.js`, the legacy `IArticle` types. Not done: pagination (4 posts), skill-based related posts | `tsc` ✅ · `pnpm check` 0 errors, 37 warnings ✅ · build against local stack ✅, and with no published posts ✅ (empty states, topic/series 404) · curl: every new route 200 with the right content type, unknown topic/series/post 404 ✅ · RSS well-formed (`xmllint`), every custom element mapped in feed HTML, relative links absolute ✅ · browser e2e 24/24 (featured, search incl. phrase/exclusion, series box, TOC jumps, older/newer, related, JSON-LD, OG card 1200×630, topic/series pages, no sideways scroll on mobile, no console errors) ✅ · 4b 50/50, highlight/sticky 19/19 ✅ · found and fixed: page-level `alternates` (canonical) dropped the site-wide feed links, so they're now set on every page that sets a canonical |
| 2026-12-06 | tests | Test suites, local only: Vitest unit tests (`tests/unit`: Markdown pipeline and sanitising, directive fallbacks, heading ids/TOC, post facts, feed HTML, post lists, dates, admin schemas, `sentences` moved to `lib/admin/text.ts`) and Playwright browser tests (`tests/e2e`, ported from the ad-hoc scripts: admin site settings, projects/experience/skills, media, post editor incl. preview/schedule/revisions, highlight + sticky toolbar, CV data, navigation caching + skeleton + logout, public blog, HTTP checks for status codes/404s/308/feeds/sitemap/robots) against a production build on the local stack with seeded `e2e-…` fixtures, cleaned up after; `pnpm test:empty-build` for the no-posts build. Fixed on the way: the skill form's tag groups followed tag sort order, so Categories could come before Domains | `pnpm test` 43/43 ✅ · `pnpm test:e2e` 75/75 ✅ · `pnpm test:empty-build` 14/14 ✅ · `tsc` ✅ · `pnpm check` 0 errors, 37 warnings ✅ · local data unchanged after runs ✅ |
| 2026-12-06 | 7a | CV data admin + default skill tags migration: Skill tags page (domains/categories with skill counts; seeded by migration `20261208120000_default_skill_tags.sql`: 9 domains, 7 categories and tags for the 34 seeded skills, through `apply_default_skill_tags()`, which `pnpm db:seed` also calls), tag picker on skills (domain/category only; skills list shows tags), role "Skills used" picker, per-highlight skills (only the role's skills; removing a role skill unlinks it from highlights), "Split the summary into highlights" for roles without any, CV sections page (education, certifications, awards, languages, volunteering), "List under Publications" on posts. New actions refresh the `cv` tag (no reader yet; 7b adds it) | `tsc` ✅ · `pnpm check` 0 errors, 37 warnings ✅ · build ✅ · e2e 29/29 (suggested tags once, topics kept out, duplicate slug, skill tags persist, smuggled topic id refused, failed save keeps ticks, role skills, 3-sentence split, highlight skill limited to the role's, unlink on role-skill removal, add highlight, education date order + course dedupe, duplicate language, bad URL, delete, post `show_on_cv`) ✅ · 3a 21/21, 3b 33/33, 3c 25/25, 4b 50/50 ✅ · local data restored ✅ |
| 2026-12-05 | 0 | CV-grade data model (organisations, roles, highlights, skills + tags, lenses, variants, JSON Resume); Phases 7–8 added | — |
