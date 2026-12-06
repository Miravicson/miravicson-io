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
| **Content management** | No external CMS. Articles are **MDX files in the repo** (`public/posts/*.mdx`) with YAML front matter parsed by `gray-matter`, rendered server-side with [`next-mdx-remote`](https://github.com/hashicorp/next-mdx-remote) and custom article components. Site copy, projects, experience and SEO data live in `lib/data/data.ts`. |
| **Asset storage** | Profile and project images are hosted on **[Cloudinary](https://cloudinary.com)** and served through `next/image`. Article thumbnails/images (`public/img/blog/`) and the résumé PDF (`public/pdf/`) are static files in the repo. |
| **Other** | `react-pdf` (in-page résumé viewer), `react-syntax-highlighter` (code blocks in articles), GitHub REST API via `axios` (latest repositories), `date-fns` |
| **Tooling** | pnpm, [Biome](https://biomejs.dev) (lint + format) |

## Getting started

Requirements: Node (see `.nvmrc`) and pnpm.

```bash
pnpm install
cp .env.example .env.local   # then fill in the values
pnpm dev                     # http://localhost:3000
```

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

## Project structure

```
app/
  (home)/            public site: home, about, articles, projects, resume, work
  auth/              Supabase auth pages (login, sign-up, password reset, …)
  protected/         example page that requires a signed-in user
  not-found.tsx      404 page for unmatched URLs
components/          site components (components/ui = shadcn/ui)
lib/
  data/data.ts       site content and SEO data
  posts.ts           reads MDX articles from public/posts
  supabase/          Supabase clients (browser, server, proxy)
public/
  posts/             articles (*.mdx)
  img/, pdf/, fonts/ static assets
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
