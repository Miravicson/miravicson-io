# Dependency Upgrade State

Tracks the work on branch `chore/dependency-security-updates` (branched from `main` @ `26cf2d2`).
**Goal:** get `pnpm audit` to zero (or as close as we can, with any leftovers written down) **without changing site behaviour or features**.

- Snapshot taken: 2026-12-05
- Toolchain: Node v24.11.1, pnpm 10.0.0 (`packageManager: pnpm@10.0.0`)
- Status legend: `TODO` · `IN PROGRESS` · `DONE` · `DEFERRED` · `BLOCKED`

---

## 1. Baseline (before any changes)

| Check | Result | Notes |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | ✅ pass | |
| `pnpm exec tsc --noEmit` | ✅ pass | |
| `pnpm build` | ✅ pass | Static, PPR and dynamic routes all build |
| `pnpm lint` | ❌ 5 errors (already on `main`) | 3 prettier quote/format errors (`app/(home)/articles/[slug]/page.tsx`, `app/layout.tsx`) and 2 `no-require-imports` errors (`utils/generateSiteMap.js`). These have nothing to do with the dependency work. |
| `pnpm audit` | ❌ **157 vulns** | 6 critical · 77 high · 68 moderate · 6 low |

**Behaviour checks for each phase:** `tsc`, `build`, and `lint` should not get worse than the baseline. Then do a manual smoke test of `pnpm dev`: the home page, the articles list, a single article (MDX plus syntax highlighting), the PDF viewer page, the theme switcher, and the Supabase auth confirm and protected pages.

---

## 2. Vulnerabilities grouped by root cause

| Vulnerable pkg | Advisories (sev) | Fixed in | Pulled in by | Fix strategy |
| --- | --- | --- | --- | --- |
| **next** | 5 crit, 16 high, 23 mod, 4 low (incl. RCE in React flight, GHSA-9qr9-h5gf-34mp) | `>=16.4.5` | direct | Bump `next` + `@next/mdx` → 16.5.0 |
| sharp | 3 high (libvips/libheif/librsvg) | `>=0.35.5` | next | Fixed by the next bump |
| **axios** | 1 crit-path, 13 high, 21 mod, 1 low | `>=1.20.0` | direct (`lib/getLatestRepos.ts`) | Bump → ^1.22.0 |
| follow-redirects, form-data | 1 mod, 1 high | `>=1.16.0`, `>=4.0.6` | axios | Fixed by the axios bump |
| **lodash-es** | 1 high, 1 mod | `>=4.18.0` | direct | Bump → ^4.18.1 |
| **next-mdx-remote** | 1 high (arbitrary code exec rendering untrusted MDX) | `>=6.0.0` | direct (`compileMDX` from `next-mdx-remote/rsc`) | **Major** bump → 6.x. See Phase 3. |
| ws | 1 mod, 2 high | `>=8.23.0` | @supabase/ssr, @supabase/supabase-js | Bump supabase packages |
| js-yaml | 2 mod, 6 high | 3.x `>=3.15.2` / 4.x `>=4.3.2` | gray-matter (3.14.2, gray-matter is already at latest), eslint chain (4.1.1) | Lockfile refresh + `pnpm.overrides` for the 3.x line under gray-matter |
| postcss, nanoid, source-map-js | 2 high + 2 mod, 3 high, 1 high | postcss `>=8.5.23` | postcss, autoprefixer, tailwind, next, styled-icons | Bump `postcss` → ^8.5.34, then refresh the lockfile |
| browserslist, baseline-browser-mapping | 2 high, 1 mod | `>=4.28.7`, `>=2.11.0` | autoprefixer, direct | Bump `autoprefixer` → ^10.7.1, `baseline-browser-mapping` → ^2.11.42 |
| brace-expansion, minimatch, cross-spawn (1 crit), flatted, @humanfs/node, ajv, picomatch | many (dev-only) | various | eslint toolchain, tailwind | Bump eslint toolchain within its current major, then refresh the lockfile. Use overrides for anything left. |
| postcss-selector-parser, yaml | 1 low + 1 mod, 1 mod | `>=6.1.5`, `>=2.8.3` | tailwindcss 3, next-mdx-remote | Lockfile refresh, falling back to overrides |

---

## 3. Outdated direct dependencies

`Risk`: **L** = patch/minor bump with no API change expected · **M** = minor bump but core to runtime, or config-affecting · **H** = major / breaking.

### dependencies

| Package | Current | Latest | Bump | Security-driven? | Used in | Risk | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| next | 16.0.5 | 16.5.0 | minor | **Yes (critical)** | everywhere | M | 1 | DONE |
| @next/mdx | 16.0.5 | 16.5.0 | minor | keep in lockstep with next | `next.config.ts` | M | 1 | DONE |
| react / react-dom | 19.2.0 | 19.3.1 | minor | Yes (RSC fixes ship alongside next) | everywhere | M | 1 | DONE |
| axios | 1.13.2 | 1.22.0 | minor | **Yes** | `lib/getLatestRepos.ts` | L | 1 | DONE |
| lodash-es | 4.17.21 | 4.18.1 | minor | **Yes** | `articles.ts`, `article-group.tsx` | L | 1 | DONE |
| @supabase/supabase-js | 2.86.0 | 2.120.0 | minor | **Yes** (ws) | `lib/supabase/*`, `app/auth/confirm` | M | 1 | DONE. Pinned to `^2.120.0` |
| @supabase/ssr | 0.8.0 | 0.12.7 | 0.x minor (= breaking by semver) | **Yes** (ws) | `lib/supabase/*`, `proxy.ts` | M/H | 1 | DONE. Pinned to `^0.12.7`; `createServerClient` cookie API (`getAll`/`setAll`) unchanged, tsc passes |
| next-mdx-remote | 5.0.0 | 6.0.0 | **major** | **Yes (high)** | `app/(home)/articles/[slug]/mdx.tsx` | H | 3 | DONE |
| @radix-ui/react-label | 2.1.8 | 2.1.18 | patch | No | `components/ui/label.tsx` | L | 2 | DONE |
| @radix-ui/react-checkbox | 1.3.3 | 1.4.2 | minor | No | `components/ui/checkbox.tsx` | L | 2 | DONE |
| @radix-ui/react-dropdown-menu | 2.1.16 | 2.2.2 | minor | No | `components/ui/dropdown-menu.tsx` | L | 2 | DONE |
| @radix-ui/react-slot | 1.2.4 | 1.5.1 | minor | No | `components/ui/button.tsx` | L | 2 | DONE |
| date-fns | 4.1.0 | 4.4.0 | minor | No | | L | 2 | DONE |
| react-syntax-highlighter | 16.1.0 | 16.1.2 | patch | No | `mdx.tsx` | L | 2 | DONE |
| slugify | 1.6.6 | 1.6.9 | patch | No | | L | 2 | DONE |
| tailwind-merge | 3.4.0 | 3.7.3 | minor | No | `lib/utils` (cn) | L | 2 | DONE |
| lucide-react | 0.511.0 | 1.88.0 | **major** | No | 4 files (icons: Laptop, Moon, Sun, Check, ChevronRight, Circle, InfoIcon) | H | 5 | DEFERRED |
| react-pdf | 10.2.0 | 11.1.0 | **major** | No | `components/custom-pdf-viewer` | H | 5 | DEFERRED |
| @heroicons/react, class-variance-authority, clsx, gray-matter, next-themes, styled-icons | up to date | | | | | | | n/a |

### devDependencies

| Package | Current | Latest | Bump | Security-driven? | Risk | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| postcss | 8.5.6 | 8.5.34 | patch | **Yes** | L | 1 | DONE |
| autoprefixer | 10.4.22 | 10.7.1 | minor | **Yes** (browserslist) | L | 1 | DONE |
| baseline-browser-mapping | 2.8.32 | 2.11.42 | minor | **Yes** | L | 1 | DONE |
| @eslint/eslintrc | 3.3.3 | 3.3.7 | patch | Yes (transitive: ajv/minimatch/js-yaml) | L | 2 | REMOVED (replaced by Biome, Phase 4) |
| eslint | 9.39.1 | 10.16.0 | **major** | No: stay on latest 9.x | M | 2 (9.x) / 5 (10) | REMOVED (replaced by Biome, Phase 4) |
| eslint-config-next | 15.3.1 | 16.5.0 | **major** | Partly (dev chain). Also mismatched with next 16 | M | 4 | REMOVED (replaced by Biome, Phase 4) |
| eslint-config-prettier | 10.1.8 | 10.1.9 | patch | No | L | 2 | REMOVED (replaced by Biome, Phase 4) |
| eslint-plugin-prettier | 5.5.4 | 5.5.7 | patch | No | L | 2 | REMOVED (replaced by Biome, Phase 4) |
| eslint-plugin-unused-imports | 4.3.0 | 4.4.1 | minor | No | L | 2 | REMOVED (replaced by Biome, Phase 4) |
| prettier | 3.7.3 | 3.10.2 | minor | No | L | 2 | REMOVED (replaced by Biome, Phase 4) |
| @types/react | 19.2.7 | 19.3.3 | minor | No | L | 1 (with react) | DONE |
| @types/react-dom | 19.2.3 | 19.3.0 | minor | No | L | 1 (with react) | DONE |
| @types/node | 20.19.25 | 26.6.11 | **major** | No | L | 2 | DONE. `^24.19.4` to match the Node 24 runtime |
| tailwindcss | 3.4.18 → 3.4.19 (in-range) | 4.3.5 | **major** | No | H | 5 | DONE in CMS Phase S (see `CMS_PLAN.md`) |
| typescript | 5.9.3 | 7.0.2 | **major** | No | H | 5 | DEFERRED |
| tailwindcss-animate, @types/lodash-es, @types/react-syntax-highlighter | up to date | | | | | | n/a |

---

## 4. Plan (one commit per phase, verify after each)

### Phase 1: Critical/high runtime security fixes (in-major bumps) · `DONE`
- `next`, `@next/mdx` → `^16.5.0`; `react`, `react-dom` → `^19.3.1`; `@types/react*` → latest 19.x
- `axios` → `^1.22.0`, `lodash-es` → `^4.18.1`
- `@supabase/supabase-js` → `^2.120.0`, `@supabase/ssr` → `^0.12.7`. **Replace `"latest"` with pinned caret ranges.** Before bumping, read the 0.9 to 0.12 changelogs for `createServerClient` cookie-API changes.
- `postcss` → `^8.5.34`, `autoprefixer` → `^10.7.1`, `baseline-browser-mapping` → `^2.11.42`
- Verify: tsc, build, smoke test (auth flow, images via remotePatterns, `cacheComponents`/PPR routes)
- **Result:** 157 → 50 vulns; all remaining are transitive (eslint chain, tailwind 3, `next-mdx-remote`, `gray-matter`) or come from `styled-components@6.1.19` (via `styled-icons`), which pins `postcss@8.4.49` → needs an override in Phase 2.
- Note: Next 16.5 now warns `ignored pnpm-lock.yaml in /Users/miravicson` because of a stray lockfile in the home dir. Harmless; nothing in the repo causes it.

### Phase 2: Safe patch/minor bumps + transitive cleanup · `DONE`
- Radix, date-fns, tailwind-merge, slugify, react-syntax-highlighter, eslint 9.x plugins, `@eslint/eslintrc`, `@types/node@^24`
- Prettier bump goes in its own commit with any `lint:fix` reformatting
- `pnpm update` (within ranges) to refresh the transitive tree
- Re-run `pnpm audit`. For leftovers with no upstream fix (expected: `js-yaml@3` under `gray-matter`), add targeted `pnpm.overrides`, e.g. `"gray-matter>js-yaml": "^3.15.2"`
- Added `partialPrefetching: false` to `next.config.ts`. This silences the new Next 16.5 warning and keeps the legacy prefetch behaviour (see Follow-ups).
- **Result:** 50 → 1 vuln. The `pnpm update` refresh cleared the whole eslint/tailwind chain and `js-yaml` (now 3.15.2 / 4.3.2), so no `gray-matter` override was needed. One override was required: `"styled-components>postcss": "^8.5.34"` (`styled-components@6.1.19` pins `postcss@8.4.49`). Only `next-mdx-remote` (Phase 3) remains.

### Phase 3: `next-mdx-remote` 5 → 6 (security major) · `DONE`
- v6 hardens JS evaluation in MDX: JS expressions/ESM are blocked by default (`blockJS` / `blockDangerousJS` options)
- Audit the MDX posts in `public/posts/` for `{expressions}`, `export`, or `import`. If none are used, the default behaviour stays the same. Otherwise opt in to the minimum needed.
- Verify every article page renders the same (compare build output and pages before and after)
- **Finding:** the posts *do* use JS. There are array props such as `list={[...]}` on list/bullet components (6 places) and `{" "}` spacers. With v6's default `blockJS: true` these would be stripped.
- **Change:** `compileMDX` options set to `blockJS: false, blockDangerousJS: true`. This is the README's recommended mode for trusted content: JS expressions are allowed, but `eval`/`Function`/`process`/`require` etc. stay blocked. Posts are repo-local files in `public/posts/`, not user input.
- **Result:** production-build HTML for all 4 articles is byte-identical between v5 and v6 once build IDs are normalised. `pnpm audit`: **0 vulnerabilities**.

### Phase 4: Replace ESLint + Prettier with Biome · `DONE`
*(Was "align `eslint-config-next` with Next 16". Replaced at the user's request by switching tooling to Biome.)*
- Added `@biomejs/biome@2.6.10` (pinned exactly) and `biome.json`:
  - Formatter migrated from `.prettierrc` (double quotes, semicolons, es5 trailing commas, 80 cols, 2 spaces)
  - Linter: `recommended` preset + `next` and `react` domains; `noUnusedImports`/`noUnusedVariables` as errors (unused vars prefixed `_` are ignored, as before)
  - CSS: Tailwind directives parsed; `@tailwind` allowed
  - Ignored: `public/`, `*.md`, `next-env.d.ts`, plus everything in `.gitignore`
  - Rules whose fixes would change code behaviour are set to **warn**: `useButtonType`, `noArrayIndexKey`, `noSvgWithoutTitle`, `noRedundantRoles`, `noNonNullAssertion`, `useIterableCallbackReturn` (see Follow-ups)
- Removed `eslint`, `eslint-config-next`, `eslint-config-prettier`, `eslint-plugin-prettier`, `eslint-plugin-unused-imports`, `@eslint/eslintrc`, `prettier`, `eslint.config.mjs`, `.prettierrc`
- Scripts: `lint`, `lint:fix`, `format`, `check`, `check:fix` (all Biome)
- `.vscode/settings.json`: Biome is the formatter for every language it handles (pinned per language so user-level Prettier settings cannot override it); fix-all + organize-imports on save; `biome.requireConfiguration`; ESLint/Prettier extensions disabled for the workspace; editor defaults match `biome.json` (2 spaces, LF, 80-col ruler). `.vscode/extensions.json` recommends `biomejs.biome`
- Applied fixes in a separate commit: formatting, import sorting, `import type`, `node:` protocol, removal of unused `React` imports (safe with `"jsx": "react-jsx"`), and the empty `{}` param in `AngledArrow`
- **Result:** `pnpm check` passes (0 errors, 42 warnings, 6 infos). The 5 pre-existing lint errors are gone. Production HTML for 10 routes is identical before and after the fixes, and the CSS bundle hash is unchanged.

### Phase 5: Optional majors with no security driver · `DEFERRED`
- `tailwindcss` 4, `typescript` 7, `lucide-react` 1.x, `react-pdf` 11 (`eslint` 10 dropped: ESLint was removed in Phase 4)
- Out of scope for this branch because of the "same behaviour" constraint. Revisit in separate branches.

---

## 5. Follow-ups (after the dependency upgrade)

| Task | Context | Status |
| --- | --- | --- |
| Evaluate `partialPrefetching: true` in `next.config.ts` | Next 16.5 wants an explicit choice when `cacheComponents` is on. We set `false` to keep behaviour (dynamic data included in `<Link>` prefetch). `true` makes prefetch static-only; Next recommends it and will make it the default in the next major. Test navigation/prefetch on PPR routes (`/articles/[slug]`, `/protected`, `/auth/error`) before switching. Do it in a separate branch. | DEFERRED (`fix/nextjs-404-and-partial-prefetch`): tested `true`. Build and navigation are fine and no link uses `prefetch={true}`, but `/articles/<missing-slug>` drops to a soft 404 (200 + `noindex`) because `params` resolve after the shell is sent, and there is no per-route opt-out. Kept `false` to keep the real 404; revisit in the next major or add a slug check in `proxy.ts` |
| Phase 5 majors (tailwind 4, TS 7, lucide-react 1.x, react-pdf 11) | No security driver; each one is a separate branch. eslint 10 no longer applies | TODO |
| Return 404 (not 500) for unknown article slugs | Already on `main`, not caused by this branch. `/articles/<missing-slug>` throws `ENOENT ... public/posts/<slug>.mdx` and returns 500. `lib/posts.ts:55` calls `fs.readFileSync` without checking that the file exists, and `app/(home)/articles/[slug]/page.tsx` never calls `notFound()`. Fix: check the slug exists (or catch `ENOENT`) and call `notFound()` from `next/navigation`; consider `dynamicParams = false` since every slug comes from `generateStaticParams`. Confirm `next start` returns 404 for a missing slug. Do it in a separate branch. | DONE (`fix/nextjs-404-and-partial-prefetch`): `getPost` returns `null` for slugs not in `getAllSlugs()` (also blocks `../` paths), and the page calls `notFound()`. `dynamicParams` is not available with `cacheComponents`. `next start` returns 404 |
| Unknown non-article URLs redirect to `/auth/login` instead of 404 | `proxy.ts` / `lib/supabase/proxy.ts` sends every path it doesn't recognise (e.g. `/does-not-exist`) to login. Decide whether public 404s should skip the auth redirect. Already on `main`. | DONE (`fix/nextjs-404-and-partial-prefetch`): the proxy now redirects only `PROTECTED_ROUTES` (`/protected`). Other URLs are public, and unknown ones get 404 with the site 404 page (new `app/not-found.tsx` reuses the `(home)` layout and UI) |
| Fix `<p>` inside `<p>` hydration error in articles | MDX wraps multi-line `<ArticleParagraph>` children in a `<p>`. `ArticleParagraph` now renders a `<div>` with the same classes (inner `<p>` margins reset), and the sibling-spacing CSS no longer requires `p.` | DONE (`fix/nextjs-404-and-partial-prefetch`) |
| Silence the "ignored pnpm-lock.yaml in /Users/miravicson" warning | Comes from a stray lockfile in the home dir, which is a local machine problem. Delete that file instead of setting `turbopack.root` / `outputFileTracingRoot`. | TODO |
| Fix Biome warnings, then promote the rules back to error | 42 warnings: `useButtonType` (adding `type="button"` changes behaviour inside forms, so check each case), `noArrayIndexKey`, `noSvgWithoutTitle` (a11y), `noNonNullAssertion` (supabase env vars), `useIterableCallbackReturn`, `useImportType`-style leftovers | TODO |

---

## 6. Progress log

| Date | Phase | Change | audit (crit/high/mod/low) | Verify |
| --- | --- | --- | --- | --- |
| 2026-12-05 | 0 | Baseline snapshot, branch created | 6 / 77 / 68 / 6 | tsc ✅ build ✅ lint ❌(5, already on main) |
| 2026-12-05 | 1 | next/@next/mdx 16.5.0, react 19.3.1, axios 1.22.0, lodash-es 4.18.1, supabase pinned + bumped, postcss/autoprefixer/baseline-browser-mapping | 1 / 32 / 16 / 1 | tsc ✅ build ✅ lint ❌(5, same as baseline) · prod-server smoke test: all routes 200, auth routes 307 as expected |
| 2026-12-05 | 2 | Radix, date-fns, tailwind-merge, slugify, react-syntax-highlighter, eslint 9.39.5 + plugins, prettier 3.10.2, @types/node 24, lockfile refresh, `styled-components>postcss` override, `partialPrefetching: false` | 0 / 1 / 0 / 0 | tsc ✅ build ✅ lint ❌(5, same as baseline) · `pnpm dev` smoke test: all routes 200, `/protected` 307, no new warnings |
| 2026-12-05 | 3 | next-mdx-remote 6.0.0 with `blockJS: false` (dangerous-JS guard kept) | 0 / 0 / 0 / 0 | tsc ✅ build ✅ lint ❌(5, same as baseline) · article HTML identical to v5 (all 4 posts) |
| 2026-12-05 | 4 | ESLint + Prettier → Biome 2.6.10; safe fixes applied | 0 / 0 / 0 / 0 | tsc ✅ build ✅ `pnpm check` ✅ (0 errors, 42 warnings) · HTML for 10 routes + CSS bundle identical before/after fixes |
