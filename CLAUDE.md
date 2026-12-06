@AGENTS.md

# miravicson.com

Personal portfolio and blog for Victor Ughonu. It is built on the Next.js + Supabase starter kit (the README is still the starter's), with Next 16.5 (App Router, Turbopack), React 19, Tailwind 3 and TypeScript 5.

## Commands

Package manager: **pnpm**. Node version: see `.nvmrc`.

| Task | Command |
| --- | --- |
| Dev server | `pnpm dev` (only one `next dev` can run per project) |
| Production build | `pnpm build` |
| Serve the build | `pnpm exec next start -p <port>` |
| Type-check | `pnpm exec tsc --noEmit` |
| Lint + format check | `pnpm check` (Biome; `pnpm check:fix` to apply) |

- There is no test suite. To verify a change, run `tsc` and `pnpm check`, build, then smoke-test the routes with `curl` against `next start` on a spare port. Check status codes, not just that the page renders.
- Biome is the only linter/formatter: double quotes, semicolons, 2 spaces, 80 columns. ESLint and Prettier were removed, so don't add them back. `pnpm check` should report 0 errors. There are known warnings, tracked in `DEPENDENCY_UPGRADE_STATE.md`.
- `next build` rewrites `next-env.d.ts`. Don't commit that change.

## Layout

- `app/(home)/`: the public site (home, `about`, `articles`, `projects`, `resume`, `work`), sharing `layout.tsx` (navbar and footer), `loading.tsx` and `not-found.tsx`.
- `app/not-found.tsx`: 404 page for unmatched URLs. It reuses the `(home)` layout and 404 UI, because `(home)/not-found.tsx` only covers routes inside that group.
- `app/auth/*`, `app/protected/`: Supabase auth pages from the starter.
- `proxy.ts` → `lib/supabase/proxy.ts`: Next 16's "Proxy" (formerly middleware). It refreshes the Supabase session and redirects logged-out users only on routes listed in `PROTECTED_ROUTES`. Every other route is public.
- `lib/posts.ts`: reads articles from `public/posts/*.mdx` (front matter via `gray-matter`). `getPost(slug)` returns `null` for unknown slugs, and the page calls `notFound()`.
- `app/(home)/articles/[slug]/mdx.tsx`: renders posts with `next-mdx-remote` v6. `blockJS: false` is deliberate, because the posts pass JS props such as `list={[...]}`. `blockDangerousJS` stays on.
- `lib/data/data.ts`: site content and SEO data.
- `components/`: site components. `components/ui/` holds shadcn/ui components.
- Path alias: `@/*` → the repo root.

## Next.js config notes

- `cacheComponents: true`, so `"use cache"` and partial prerendering are on. With Cache Components:
  - `dynamicParams` isn't available.
  - A `notFound()` that runs after the shell has started streaming gives a 200 with `noindex`, not a 404.
- `partialPrefetching: false` is intentional. Turning it on made unknown article slugs return soft 404s. Revisit in the next Next major.

## Writing articles

- Posts live in `public/posts/<slug>.mdx`. The slug comes from the filename.
- `<ArticleParagraph>` renders a `<div>`, not a `<p>`, because MDX wraps multi-line children in their own `<p>`. Don't change it back to `<p>`, or you'll get invalid nesting and a hydration error.

## Environment

Copy `.env.example` to `.env.local`. The Supabase URL and publishable key are needed for auth. If they're missing, the proxy skips the auth check. `lib/getLatestRepos.ts` uses `GITHUB_AUTH_TOKEN`. The other `GITHUB_*` variables in `.env.example` are unused.

## Tracking

`DEPENDENCY_UPGRADE_STATE.md` records the dependency-upgrade history and the open follow-ups (Phase 5 majors, Biome warnings). Update it when you finish one of those items.
