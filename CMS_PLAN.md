# Supabase CMS plan

Branch: `feat/supabase-cms` (cut from `main` @ `4869872` on 2026-12-05). Each phase below ships as its own PR.

## Status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Branch + written plan | DONE |
| 1 | Foundation: Supabase CLI, migrations, RLS, storage bucket, types | TODO |
| 2 | Read layer + seed from `lib/data/data.ts` (no visible change) | TODO |
| 3 | Admin area (`/admin`) | TODO |
| S | Styling consolidation: Tailwind v4 + CSS Modules (plain CSS or SCSS) | TODO (decided) |
| 4 | Markdown posts (code highlighting, Mermaid) + MDX migration | TODO |
| 5 | Gradual Cloudinary → Supabase Storage migration | TODO |
| 7 | CV from data: CV sections, skills/tags, lenses, `/cv` + PDF + JSON Resume | TODO |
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
- Blog posts are authored in **Markdown**, with code highlighting and Mermaid diagrams (see Phase 4).

## Architecture

```
Browser ──(public pages)──► Next.js server components
                              └─ lib/content/*  ("use cache" + cacheTag, anon client, RLS: read published)
Admin ──(/admin, Supabase session)──► Server Actions ── writes (RLS: admin only) ──► Postgres
                                         └─ updateTag(...) → public pages refresh
Admin browser ──(upload, RLS: admin only)──► Supabase Storage bucket "media" ─► row in `media` table
```

- **Reads** go through a cookie-less Supabase client that uses the publishable key. This is required because `"use cache"` functions can't read cookies. RLS only exposes published content to this client. Public pages stay static or partially prerendered and fast.
- **Writes** happen only in Server Actions under `/admin`, using the cookie-based server client (`lib/supabase/server.ts`). The real guarantee is RLS: only the admin role can write. After each save the action calls `updateTag()`, so changes appear immediately (Next 16.5 API: `updateTag` in Server Actions, `revalidateTag(tag, 'max')` elsewhere).

## Data model (SQL migrations in `supabase/migrations/`)

| Table | Key columns | Replaces |
|---|---|---|
| `media` | `id`, `bucket`, `path`, `external_url` (legacy Cloudinary), `alt`, `width`, `height`, `mime`, `size`, `created_at` | Registry of every image and file. `external_url` lets Cloudinary items keep working until they're moved. |
| `profile` (single row) | `name`, `designation`, `avatar_id`/`avatar_small_id` → media, `email`, `phone`, `address`, `about_title`, `about_md` (Markdown text), `current_project`, `current_project_url`, `resume_id` → media, `socials` jsonb, `seo` jsonb | `userData` top-level fields, `about`, `SEO`, `socialLinks`, `resumeUrl` |
| `experiences`, `projects`, `skills` + CV tables | See **CV data model** below | `experience[]`, `projects[]`, `selectedProjects[]`, the tech-stack list in `components/tech-stack-thumbnail.tsx` |
| `posts` | `slug` (unique), `title`, `excerpt`, `body_md` text (Markdown, the source of truth), `cover_id`/`thumbnail_id` → media, `tags` text[], `status` (`draft`/`published`), `published_at`, `updated_at`, `seo` jsonb | `public/posts/*.mdx` |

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
- Vercel: connect the Supabase Vercel integration (or set the env vars by hand) for Production and Preview. Add `SUPABASE_SECRET_KEY` as a **server-only** env var; it's used only to read drafts in draft mode.
- `next.config.ts`: add the Supabase Storage host (`<ref>.supabase.co/storage/v1/object/public/**`) to `images.remotePatterns`. Keep Cloudinary.

### Phase 2: Read layer + seed (site renders from the DB, no visible change)
- One-off seed script `scripts/seed-from-data.ts` copies `lib/data/data.ts` into the tables. Media rows get `external_url` pointing at the existing Cloudinary and `public/` URLs.
- `lib/content/{profile,projects,experience,tech-stack,posts}.ts`: typed getters using `"use cache"`, `cacheTag(...)` (e.g. `profile`, `projects`, `posts`, `post:<slug>`) and `cacheLife('max')`. A `mediaUrl(media)` helper returns the Storage public URL, or `external_url` for items not migrated yet.
- Switch every `data.ts` consumer to use these getters. Server components fetch the data and pass it as props to the 4 client components (`about-me`, `selected-projects`, `latest-code`, `navbar`). Also update `app/layout.tsx` metadata and `seo-provider`.
- **Done when:** production HTML for all routes is the same as before (the same before/after diff method used in the dependency upgrade).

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

### Phase 3: Admin area
- Add `/admin` to `PROTECTED_ROUTES` in `lib/supabase/proxy.ts`. `app/admin/layout.tsx` also checks `is_admin` on the server and calls `notFound()` for anyone else.
- Pages:
  - Dashboard
  - Posts: list, create, edit, publish/unpublish
  - Profile & About
  - Experience
  - Projects: drag to reorder, toggle "featured"
  - Tech stack
  - Media library: upload, alt text, list, delete with an in-use check
- Forms use Server Actions with zod validation, and call `updateTag` after each write. The UI reuses `components/ui` (shadcn), adding form, textarea, dialog and table components as needed.
- Uploads go straight from the browser to Storage (`lib/supabase/client.ts`, protected by RLS). The browser reads width and height, then a Server Action inserts the `media` row.

### Phase 4: Markdown posts (code, Mermaid) + MDX migration
- **Format:** posts are stored as Markdown (`posts.body_md`): CommonMark + GFM (tables, task lists, strikethrough, footnotes). Markdown is portable and tool-agnostic, so the content isn't tied to an editor. A WYSIWYG editor that reads and writes Markdown (such as Milkdown) can be added later without migrating any content.
- **Editor (admin):** a CodeMirror 6 Markdown editor with a toolbar (bold, link, heading, code block, Mermaid block, image) and a **side-by-side live preview** that uses the same renderer as the public page.
  - Images can be pasted, dragged in, or picked from the media library. They are uploaded to Storage and inserted as `![alt](media:<uuid>)`.
  - Because of the `media:` reference, posts never contain raw storage URLs, so moving files from Cloudinary to Storage never requires editing posts.
- **Rendering (server):** a unified pipeline: `remark-parse` → `remark-gfm` → a highlight plugin (`==text==` → `<mark>`, which replaces `ArticleHighlight`) → `remark-rehype` → `rehype-sanitize` (raw HTML disabled or allow-listed) → Shiki for code → `hast-util-to-jsx-runtime`. The last step maps elements to the existing article components:

  | Element | Renders as |
  | --- | --- |
  | `p` | `ArticleParagraph` |
  | `h2`/`h3` | `ArticleHeader` |
  | `ul`/`ol` | `ArticleBullet` / `ArticleOrderedList` |
  | `img` | `ArticleImage` with `next/image` (resolves `media:` refs and stored width/height) |
- **Code blocks:** highlighted by **Shiki** on the server, with dual light/dark themes switched by CSS variables, so no highlighting JavaScript is sent to the browser. Supports a language label, a copy button (a small client component), and line highlighting through `rehype-pretty-code` syntax. This replaces `react-syntax-highlighter`.
- **Mermaid:** ` ```mermaid ` fences skip Shiki and render as a `<Mermaid>` client component.
  - The `mermaid` library is loaded lazily, and only on posts that contain a diagram. Diagrams re-render when the light/dark theme changes.
  - The diagram source sits inside a `<pre>`, so there's readable text without JavaScript and for search engines.
  - Considered but not chosen: rendering the SVG at save time. It sends no JS, but light/dark theming gets complicated and it needs a headless browser.
- **Articles page:** `app/(home)/articles/[slug]/page.tsx` reads from `lib/content/posts.ts`. `generateStaticParams` returns the published slugs. Unknown slugs still call `notFound()` and must still return a real 404.
- **Draft previews:** a "Preview" button in the post editor calls a Route Handler (`app/api/draft/route.ts`). It checks `is_admin` with the cookie session, then calls `draftMode().enable()` and redirects to `/articles/<slug>`.
  - In draft mode, `"use cache"` getters re-run on every request (Next 16.5 behaviour) and can read `draftMode().isEnabled`, but not cookies. So drafts are read with a server-only client using `SUPABASE_SECRET_KEY`, and only when draft mode is on.
  - Only an admin can turn draft mode on, because the bypass cookie is set by the admin-checked route.
  - A banner on the page shows "Draft preview" with an "Exit" link (`/api/draft/disable`). Unpublished slugs return 404 for everyone else.
- **Migration:** `scripts/migrate-mdx-posts.ts` converts the 4 MDX posts to Markdown and inserts them as published.

  | MDX | Becomes |
  | --- | --- |
  | Front matter | Columns |
  | `<ArticleParagraph>` | Plain paragraph |
  | `<ArticleHeader>` | `##` |
  | `list={[...]}` components | Markdown lists |
  | `<ArticleHighlight>` | `==…==` |
  | `<SyntaxHighlighter>` | Fenced code |
  | `<ArticleImage>` | Images uploaded to Storage, with `media:` refs |

  Then compare screenshots before and after, and fix anything left over in the editor.
- Then remove `public/posts`, `lib/posts.ts`, `next-mdx-remote`, `@next/mdx`, the MDX page extensions and `react-syntax-highlighter`. `gray-matter` stays only as a dev dependency for the migration script, or is removed after it runs.

### Phase 5: Gradual Cloudinary → Storage migration
- A "Move to Storage" action, per item or for everything, in the media library. It downloads the `external_url` file, uploads it to the bucket, sets `path`, and clears `external_url`. Pages switch over automatically through `mediaUrl()`.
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
- New: `supabase/` (config, migrations, seed), `lib/supabase/public.ts`, `lib/supabase/database.types.ts`, `lib/content/*`, `app/admin/**`, `components/editor/*` (CodeMirror Markdown editor + preview), `lib/markdown/*` (renderer pipeline), `scripts/*`
- Changed: `lib/supabase/proxy.ts` (`PROTECTED_ROUTES`), `next.config.ts` (`remotePatterns`), `app/(home)/articles/[slug]/page.tsx` and `mdx.tsx` (replaced by a renderer), the 10 consumers of `data.ts`, `app/layout.tsx`
- Reused: `lib/supabase/{server,client}.ts`, `components/ui/*`, `app/(home)/articles/components/*` (become the renderer targets), `ArticleList` in `app/(home)/articles/articles.ts`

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

## Risks and notes
- **Builds now depend on Supabase:** env vars must be set wherever the site builds. If Supabase is down at build time, the build fails.
- **Free-plan limits** (check current numbers on supabase.com/pricing):
  - No automatic backups or point-in-time recovery. **Mitigation:** a daily GitHub Action runs `supabase db dump` (schema + data) and syncs the `media` bucket, keeping the dumps as workflow artifacts or in a private repo. The same job also keeps the project active, because free projects are **paused after about a week with no activity**.
  - No image transforms: `next/image` on Vercel handles resizing. Vercel's free tier has its own image-optimization quota, so watch it.
  - Small database, storage and per-file size limits: plenty for a portfolio, but upload-size checks in the admin should match them.
- **Package checks:** check that the unified/remark/rehype, Shiki, Mermaid, CodeMirror and Iconify packages and `@supabase/ssr` work with React 19.3 / Next 16.5 before Phase 4. Read the Next docs for any API before using it (`AGENTS.md`).

## Open questions
None blocking. Phase 8 (AI) needs an LLM provider and model chosen when it starts.

## Progress log

| Date | Phase | Change | Verify |
| --- | --- | --- | --- |
| 2026-12-05 | 0 | Branch created, plan written | — |
| 2026-12-05 | 0 | Recorded decisions: Vercel, Supabase Free, draft previews; icon approach proposed | — |
| 2026-12-05 | 0 | Icon approach decided; posts switched to Markdown (Shiki, Mermaid); styling consolidation proposed (Phase S) | — |
| 2026-12-05 | 0 | Styling decided: Tailwind v4 + CSS Modules | — |
| 2026-12-05 | 0 | CV-grade data model (organisations, roles, highlights, skills + tags, lenses, variants, JSON Resume); Phases 7–8 added | — |
