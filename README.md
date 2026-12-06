# miravicson.com

Personal portfolio and blog of **Victor Ughonu**, Full Stack Engineer. Live at [miravicson.com](https://miravicson.com).

The site has a home page, articles, work experience, projects, an about page and a résumé. It was bootstrapped from the [Next.js + Supabase starter kit](https://github.com/vercel/next.js/tree/canary/examples/with-supabase), which provides the auth pages.

## Tech stack

| Area | What's used |
| --- | --- |
| **Framework** | [Next.js 16](https://nextjs.org) (App Router, Turbopack, Cache Components / partial prerendering) on React 19 |
| **Language** | TypeScript 5 |
| **Authentication** | [Supabase Auth](https://supabase.com/docs/guides/auth) via `@supabase/ssr` (cookie-based sessions). Email + password sign-up, login, password reset and email confirmation. Sessions are refreshed in `proxy.ts`, which also guards `/protected`. |
| **Styling & CSS** | [Tailwind CSS 3](https://tailwindcss.com) with PostCSS + Autoprefixer and `tailwindcss-animate`. [shadcn/ui](https://ui.shadcn.com) components (built on [Radix UI](https://www.radix-ui.com)) with `class-variance-authority`, `clsx` and `tailwind-merge`. Light/dark theme via [`next-themes`](https://github.com/pacocoursey/next-themes). |
| **Fonts** | IBM Plex Sans, Inter and Rubik through `next/font/google`, plus GT Pressura Mono (local) |
| **Icons** | Heroicons, Lucide and Styled Icons |
| **Content management** | No external CMS. Articles are **MDX files in the repo** (`public/posts/*.mdx`) with YAML front matter parsed by `gray-matter`, rendered server-side with [`next-mdx-remote`](https://github.com/hashicorp/next-mdx-remote) and custom article components. Profile, social links, projects, experience, tech stack and SEO data live in **Supabase Postgres** and are read through `lib/content` (cached with `"use cache"`). A custom admin is planned (see `CMS_PLAN.md`). |
| **Asset storage** | Profile and project images are hosted on **[Cloudinary](https://cloudinary.com)** and served through `next/image`. Article thumbnails/images (`public/img/blog/`) and the résumé PDF (`public/pdf/`) are static files in the repo. |
| **Other** | `react-pdf` (in-page résumé viewer), `react-syntax-highlighter` (code blocks in articles), GitHub REST API via `axios` (latest repositories), `date-fns` |
| **Tooling** | pnpm, [Biome](https://biomejs.dev) (lint + format) |

## Getting started

Requirements: Node (see `.nvmrc`) and pnpm.

```bash
pnpm install
cp .env.example .env.local   # production values (used by builds)
pnpm db:start                # local Supabase (needs Docker)
pnpm db:env                  # point `pnpm dev` at the local Supabase
pnpm dev                     # http://localhost:3000
```

See [Supabase: development and production](#supabase-development-and-production) for how the two environments are kept apart.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (anon) key |
| `GITHUB_AUTH_TOKEN` | GitHub token for fetching the latest repositories |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret key (admin script; draft previews later). Never expose it with `NEXT_PUBLIC_` |

If the Supabase variables are missing, the public site still works and the auth check in the proxy is skipped.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm check` | Biome lint + format check (`pnpm check:fix` to apply fixes) |
| `pnpm lint` / `pnpm format` | Lint only / format only |
| `pnpm db:start` / `pnpm db:stop` | Start / stop the local Supabase stack (Docker) |
| `pnpm db:reset` | Recreate the local database from `supabase/migrations` |
| `pnpm db:test` | Run the database tests (access rules, triggers) |
| `pnpm db:types` | Regenerate `lib/supabase/database.types.ts` |
| `pnpm db:env` | Write `.env.development.local` from the running local stack (`--force` to overwrite) |
| `pnpm db:seed` | Copy the content in `lib/data/data.ts` into the database. Only inserts missing rows, so it never undoes your edits (`--overwrite` resets them) |
| `pnpm db:lint` / `pnpm db:new <name>` | Lint the schema / create a new migration file |

## Supabase: development and production

The site uses one Supabase project in production and a **local Supabase stack (Docker) for development**. Schema changes are SQL migrations in `supabase/migrations/`, and access rules (RLS) are tested in `supabase/tests/database/`.

### How the environments stay apart

| | Development | Production |
| --- | --- | --- |
| Database | Local stack at `http://127.0.0.1:54321` | Project `mrjgyhwsdcwkqdeexxth` |
| Env file | `.env.development.local` (made by `pnpm db:env`) | `.env.local` locally; Vercel environment variables when deployed |
| Used by | `pnpm dev` | `pnpm build`, `next start`, Vercel |

- **Env files:** Next.js loads `.env.development.local` before `.env.local`, but only in development. So `pnpm dev` uses the local database, while builds use production. If `.env.development.local` is missing, `pnpm dev` silently uses **production**, so run `pnpm db:env` first.
- **The Supabase CLI targets the local stack by default.** Commands only reach production with `--remote`. Always read the `Target:` line in the output.
- **Scripts that write data** (e.g. `scripts/set-admin.mts`) refuse a non-local URL unless you pass `--production` **and** type the project ref to confirm (or set `CONFIRM_PROJECT_REF`).
- **Env files and backups:** both are git-ignored (`.env*.local`, `backups/`).

### Development

```bash
pnpm db:start          # start the local stack (first run downloads Docker images)
pnpm db:env            # write .env.development.local, then restart `pnpm dev`
pnpm db:seed           # load the site content into the local database
pnpm dev
```

The site reads its content from the database, so an empty database fails the build on purpose. Re-run `pnpm db:seed` after `pnpm db:reset`.

- **Local admin account:** `pnpm db:env` also writes a local-only login to `.env.development.local` (`LOCAL_ADMIN_EMAIL=admin@example.test`, `LOCAL_ADMIN_PASSWORD=admin-password-123`). Override them by setting those variables before running `pnpm db:env`. Create the account once per local database (again after `pnpm db:reset`):

  ```bash
  set -a; source .env.development.local; set +a
  node scripts/set-admin.mts
  ```

  Then sign in at `http://localhost:3000/auth/login`. The script uses `LOCAL_ADMIN_*` only when the target is the local stack, so these credentials can never create a production account.
- **Supabase Studio** (tables, storage, auth users): http://127.0.0.1:54323. Test emails go to Mailpit at http://127.0.0.1:54324.
- **Stop the stack** with `pnpm db:stop`; local data is kept between restarts.

**Changing the schema**

```bash
pnpm db:new add_something   # creates supabase/migrations/<timestamp>_add_something.sql
# write the SQL (include RLS policies for any new table)
pnpm db:reset               # rebuild the LOCAL database from all migrations
pnpm db:test                # pgTAP tests: access rules, triggers, constraints
pnpm db:lint                # Supabase schema linter
pnpm db:types               # regenerate lib/supabase/database.types.ts
```

Rules:
- Never edit a migration that has already reached production; add a new one.
- Don't change the schema in the Supabase dashboard. If it happens, capture it with `pnpm exec supabase db diff --remote -f <name>`.
- Breaking changes go in two steps ("expand, then contract"): add the new column or table and ship code that uses it, then remove the old one in a later migration.
- Changes to `supabase/config.jsonc` need `pnpm db:stop && pnpm db:start`; `db:reset` doesn't reload them.

### Production

**One-time setup**

1. Link the CLI (it asks for the database password):
   ```bash
   pnpm exec supabase link --project-ref mrjgyhwsdcwkqdeexxth
   ```
2. In the Supabase dashboard, turn off **Authentication → Sign In / Providers → Allow new users to sign up**. The site has a single admin.
3. Create the admin account (asks you to type the project ref):
   ```bash
   read "EMAIL?Email: "; read -s "PASS?Password: "; echo; read -s "SUPABASE_SECRET_KEY?Secret key: "; echo
   SUPABASE_URL=https://mrjgyhwsdcwkqdeexxth.supabase.co SUPABASE_SECRET_KEY="$SUPABASE_SECRET_KEY" \
     ADMIN_PASSWORD="$PASS" node scripts/set-admin.mts "$EMAIL" --production
   ```
   The secret key is in the dashboard under **Project Settings → API Keys**. Leave out `ADMIN_PASSWORD` if the account already exists. The `read` syntax above is for zsh; in bash use `read -p "Email: " EMAIL` and `read -s -p "Password: " PASS`.
4. On Vercel, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production and Preview (the Supabase Vercel integration can do this). Add `SUPABASE_SECRET_KEY` as a server-only variable; never prefix it with `NEXT_PUBLIC_`.

**Releasing a schema change**

```bash
pnpm exec supabase migration list --remote       # what production already has
pnpm exec supabase db push --remote --dry-run    # what would be applied (paste into the PR)

TS=$(date +%Y%m%d-%H%M%S)                        # backup first (the Free plan has no point-in-time restore)
pnpm exec supabase db dump --remote -f backups/$TS-prod-schema.sql
pnpm exec supabase db dump --remote --data-only -f backups/$TS-prod-data.sql

pnpm exec supabase db push --remote              # apply (asks to confirm; --yes when not in a terminal)
pnpm exec supabase migration list --remote       # verify: every local migration has a remote match
pnpm exec supabase db lint --remote --level warning
```

- **When to push:** just before merging the code that needs the new schema. Migrations must keep working with the code that is live at that moment.
- **If something goes wrong:** each migration file runs in one transaction, so a failing file rolls back. To undo a successful migration, write a new migration that reverses it, or restore from the backup.

### Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| A CLI command says "Local database is up to date" when you meant production | Add `--remote` |
| `pnpm dev` shows production data | `.env.development.local` is missing: run `pnpm db:env` and restart `pnpm dev` |
| A script says "Refusing to write to …" | It points at production. Add `--production` only if that's intended |
| Config change (e.g. sign-ups) has no effect locally | `pnpm db:stop && pnpm db:start` |
| Local images from Storage don't load in `next/image` | `pnpm db:env` was not run, or `pnpm dev` wasn't restarted after it |

## Project structure

```
app/
  (home)/            public site: home, about, articles, projects, resume, work
  auth/              Supabase auth pages (login, sign-up, password reset, …)
  protected/         example page that requires a signed-in user
  not-found.tsx      404 page for unmatched URLs
components/          site components (components/ui = shadcn/ui)
lib/
  content/           read layer: typed, cached getters for site content
  data/data.ts       old hard-coded content; now only the seed source
  posts.ts           reads MDX articles from public/posts
  supabase/          Supabase clients (browser, server, proxy, public read) + generated DB types
  storage/           storage providers, mediaUrl(), media:<id> refs
public/
  posts/             articles (*.mdx)
  img/, pdf/, fonts/ static assets
scripts/             one-off scripts (set-admin, db:env); write scripts guard production
supabase/
  migrations/        SQL schema migrations (applied in filename order)
  tests/database/    pgTAP tests for access rules and triggers
  config.jsonc       local stack config
proxy.ts             Next.js Proxy: session refresh + route protection
styles/globals.css   Tailwind layers and global styles
```

## Writing an article

1. Add `public/posts/<slug>.mdx`. The filename becomes the URL (`/articles/<slug>`).
2. Add the front matter:

   ```yaml
   ---
   title: "Article title"
   excerpt: "One-line summary shown on the articles page"
   date: "2025-01-31"
   thumbnail: "/img/blog/<slug>/cover.jpg"
   ---
   ```

3. Write the body in Markdown/MDX. You can use these components without importing them: `ArticleParagraph`, `ArticleHeader`, `ArticleBullet`, `ArticleOrderedList`, `ArticleHighlight`, `ArticleImage` and `SyntaxHighlighter`.
4. Put the article's images in `public/img/blog/<slug>/`.

Unknown slugs return a 404.
