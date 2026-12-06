/**
 * One-off (re-runnable) migration: public/posts/*.mdx → posts (Markdown).
 *
 * - Front matter → columns; `tags` → tags (group "topic") + post_tags.
 * - ArticleParagraph → paragraphs, ArticleHeader → `##`, ArticleBullet /
 *   ArticleOrderedList → lists, ArticleHighlight → `:highlight[…]`,
 *   SyntaxHighlighter → fenced code.
 * - The cover image (front matter `coverImage`, also the first ArticleImage)
 *   is uploaded to Storage (`media/posts/<slug>/<file>`) and set as cover_id.
 *   Any other ArticleImage becomes `::image{src="media:<id>"}`.
 * - Posts are inserted as published with their original dates. Existing
 *   slugs are skipped unless --overwrite.
 *
 * Usage:
 *   node scripts/migrate-mdx-posts.mts --dry-run      # print the Markdown, write nothing
 *   set -a; source .env.development.local; set +a
 *   node scripts/migrate-mdx-posts.mts                # local stack
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/migrate-mdx-posts.mts --production
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import matter from "gray-matter";
import type {
  List,
  ListItem,
  Paragraph,
  PhrasingContent,
  Root,
  RootContent,
} from "mdast";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { analyzeMarkdown } from "../lib/blog/analyze.ts";
import type { Database } from "../lib/supabase/database.types.ts";
import { ensureWritableTarget } from "./lib/target.mts";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const overwrite = args.includes("--overwrite");
const POSTS_DIR = path.join(process.cwd(), "public", "posts");
const PUBLIC_DIR = path.join(process.cwd(), "public");

// ── MDX → Markdown ───────────────────────────────────────────────────────

// biome-ignore lint/suspicious/noExplicitAny: MDX/estree nodes are loosely typed here
type Any = any;

/** React's JSX whitespace rules (Babel's cleanJSXElementLiteralChild). */
function cleanJsxText(raw: string): string {
  const lines = raw.split(/\r\n|\n|\r/);
  let last = 0;
  lines.forEach((l, i) => {
    if (/[^ \t]/.test(l)) last = i;
  });
  let out = "";
  lines.forEach((line, i) => {
    let t = line.replace(/\t/g, " ");
    if (i !== 0) t = t.replace(/^[ ]+/, "");
    if (i !== lines.length - 1) t = t.replace(/[ ]+$/, "");
    if (t) {
      if (i !== last) t += " ";
      out += t;
    }
  });
  return out;
}

const text = (value: string): PhrasingContent => ({ type: "text", value });
const highlight = (children: PhrasingContent[]): PhrasingContent =>
  ({
    type: "textDirective",
    name: "highlight",
    attributes: {},
    children,
  }) as Any;

/** A list item expression (string literal or JSX) → phrasing content. */
function fromEstree(node: Any): PhrasingContent[] {
  switch (node.type) {
    case "Literal":
      return typeof node.value === "string" ? [text(node.value)] : [];
    case "JSXText":
      return [text(cleanJsxText(node.value))];
    case "JSXExpressionContainer":
      return node.expression.type === "Literal" &&
        typeof node.expression.value === "string"
        ? [text(node.expression.value)]
        : [];
    case "JSXFragment":
      return node.children.flatMap(fromEstree);
    case "JSXElement": {
      const name = node.openingElement.name.name;
      const children = node.children.flatMap(fromEstree);
      if (name === "ArticleHighlight") return [highlight(children)];
      if (name === "span") return children;
      throw new Error(`Unsupported element in a list: <${name}>`);
    }
    default:
      throw new Error(`Unsupported list expression: ${node.type}`);
  }
}

/** Markdown phrasing from the MDX tree → plain phrasing + directives. */
function fromPhrasing(nodes: Any[]): PhrasingContent[] {
  return nodes.flatMap((n): PhrasingContent[] => {
    if (n.type === "text")
      return [text(n.value.replace(/[ \t]*\n[ \t]*/g, " "))];
    if (n.type === "mdxTextExpression" || n.type === "mdxFlowExpression") {
      const v = n.value.trim();
      return /^(["'`])[\s\S]*\1$/.test(v) ? [text(v.slice(1, -1))] : [];
    }
    if (n.type === "mdxJsxTextElement") {
      if (n.name === "ArticleHighlight") {
        return [highlight(tidy(fromPhrasing(n.children)))];
      }
      if (n.name === "span") return fromPhrasing(n.children);
      throw new Error(`Unsupported inline element <${n.name}>`);
    }
    if (n.children) return [{ ...n, children: fromPhrasing(n.children) }];
    return [n];
  });
}

/** Merge adjacent text, collapse spaces, trim the ends. */
function tidy(nodes: PhrasingContent[]): PhrasingContent[] {
  const out: PhrasingContent[] = [];
  for (const n of nodes) {
    const prev = out.at(-1);
    if (n.type === "text" && prev?.type === "text") prev.value += n.value;
    else out.push(n.type === "text" ? { ...n } : n);
  }
  for (const n of out)
    if (n.type === "text") n.value = n.value.replace(/ {2,}/g, " ");
  const first = out[0];
  const last = out.at(-1);
  if (first?.type === "text") first.value = first.value.replace(/^\s+/, "");
  if (last?.type === "text") last.value = last.value.replace(/\s+$/, "");
  return out.filter((n) => n.type !== "text" || n.value !== "");
}

const paragraph = (children: PhrasingContent[]): Paragraph => ({
  type: "paragraph",
  children: tidy(children),
});

function dedent(code: string) {
  const lines = code.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(
    ...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)?.[0].length ?? 0)
  );
  return lines.map((l) => l.slice(indent)).join("\n");
}

interface ImageRef {
  url: string;
  alt: string;
}

const BLOCKS = new Set([
  "ArticleParagraph",
  "ArticleHeader",
  "ArticleBullet",
  "ArticleOrderedList",
  "ArticleImage",
  "SyntaxHighlighter",
]);

/** Converts one post body. Images are returned for upload, by URL. */
function convertBody(mdx: string) {
  const tree = unified().use(remarkParse).use(remarkMdx).parse(mdx) as Any;
  const images: ImageRef[] = [];

  /** Any flow node (top level or inside a component) → Markdown blocks. */
  function flow(node: Any): RootContent[] {
    if (node.type === "paragraph") {
      // A one-line block component (`<ArticleHeader>…</ArticleHeader>`)
      // parses as a paragraph that wraps it.
      const real = node.children.filter(
        (c: Any) => !(c.type === "text" && !c.value.trim())
      );
      if (
        real.length === 1 &&
        real[0].type === "mdxJsxTextElement" &&
        BLOCKS.has(real[0].name)
      ) {
        return component({
          ...real[0],
          children: [{ type: "paragraph", children: real[0].children }],
        });
      }
      const p = paragraph(fromPhrasing(node.children));
      return p.children.length ? [p] : [];
    }
    if (node.type === "mdxJsxFlowElement") return component(node);
    if (node.type === "mdxFlowExpression") {
      // `{" "}` between blocks: whitespace only, nothing to keep.
      const p = paragraph(fromPhrasing([node]));
      return p.children.length ? [p] : [];
    }
    throw new Error(`Unexpected node: ${node.type}`);
  }

  function component(node: Any): RootContent[] {
    const attr = (name: string) =>
      node.attributes.find((a: Any) => a.name === name)?.value;
    switch (node.name) {
      case "ArticleParagraph":
        return node.children.flatMap(flow);
      case "ArticleHighlight":
        return [
          paragraph([
            highlight(
              tidy(
                fromPhrasing(
                  node.children.flatMap((c: Any) => c.children ?? [c])
                )
              )
            ),
          ]),
        ];
      case "ArticleHeader": {
        const kids = node.children.flatMap((c: Any) =>
          c.type === "paragraph" ? c.children : [c]
        );
        return [
          { type: "heading", depth: 2, children: tidy(fromPhrasing(kids)) },
        ];
      }
      case "ArticleBullet":
      case "ArticleOrderedList": {
        const expr = attr("list")?.data?.estree?.body?.[0]?.expression;
        if (expr?.type !== "ArrayExpression") {
          throw new Error(`${node.name} without list={[...]}`);
        }
        const list: List = {
          type: "list",
          ordered: node.name === "ArticleOrderedList",
          spread: false,
          children: expr.elements.map(
            (el: Any): ListItem => ({
              type: "listItem",
              spread: false,
              children: [paragraph(fromEstree(el))],
            })
          ),
        };
        return [list];
      }
      case "ArticleImage":
        images.push({ url: attr("imageUrl"), alt: attr("alt") ?? "" });
        return [{ type: "html", value: `<!--image:${attr("imageUrl")}-->` }];
      case "SyntaxHighlighter": {
        const expr = node.children[0]?.data?.estree?.body?.[0]?.expression;
        const raw =
          expr?.type === "TemplateLiteral"
            ? expr.quasis.map((q: Any) => q.value.cooked).join("")
            : String(expr?.value ?? "");
        return [
          { type: "code", lang: attr("language") ?? null, value: dedent(raw) },
        ];
      }
      default:
        throw new Error(`Unsupported component <${node.name}>`);
    }
  }

  const out = (tree.children as Any[]).flatMap(flow);
  return { root: { type: "root", children: out } as Root, images };
}

function stringify(root: Root) {
  return String(
    unified()
      .use(remarkStringify, {
        bullet: "-",
        emphasis: "_",
        rule: "-",
        fences: true,
      })
      .use(remarkGfm)
      .use(remarkDirective)
      .stringify(root)
  );
}

/** Replaces image placeholders (cover removed, others → ::image). */
function placeImages(
  markdown: string,
  cover: string | null,
  ids: Map<string, string>
) {
  return markdown
    .replace(/<!--image:(.*?)-->\n*/g, (_m, url: string) =>
      url === cover ? "" : `::image{src="media:${ids.get(url)}"}\n\n`
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .concat("\n");
}

// ── Image dimensions (JPEG / PNG headers) ────────────────────────────────

function dimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        ![0xc4, 0xc8, 0xcc].includes(marker)
      ) {
        return {
          height: buf.readUInt16BE(i + 5),
          width: buf.readUInt16BE(i + 7),
        };
      }
      i += 2 + len;
    }
  }
  return null;
}

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

// ── Run ──────────────────────────────────────────────────────────────────

const files = readdirSync(POSTS_DIR)
  .filter((f) => f.endsWith(".mdx"))
  .sort();
const posts = files.map((file) => {
  const slug = file.replace(/\.mdx$/, "");
  const { data: fm, content } = matter(
    readFileSync(path.join(POSTS_DIR, file), "utf8")
  );
  const { root, images } = convertBody(content);
  return { slug, fm, markdown: stringify(root), images };
});

if (dryRun) {
  for (const p of posts) {
    console.log(`\n===== ${p.slug} (${p.fm.date}) cover=${p.fm.coverImage}\n`);
    console.log(
      placeImages(
        p.markdown,
        p.fm.coverImage ?? null,
        new Map(p.images.map((i) => [i.url, "<id>"]))
      )
    );
  }
  process.exit(0);
}

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  console.error(
    "Usage: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/migrate-mdx-posts.mts [--production] [--overwrite] | --dry-run"
  );
  process.exit(1);
}
await ensureWritableTarget(url, args);
const db = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function must<T>(res: { data: T; error: unknown }, what: string): T {
  if (res.error) {
    console.error(`Failed: ${what}`, res.error);
    process.exit(1);
  }
  return res.data;
}

/** Like must(), for queries that must return a row. */
function one<T>(
  res: { data: T; error: unknown },
  what: string
): NonNullable<T> {
  const data = must(res, what);
  if (data == null) {
    console.error(`Failed: ${what} (no row)`);
    process.exit(1);
  }
  return data;
}

/** Uploads a /public image to Storage once and returns its media id. */
async function mediaFor(slug: string, image: ImageRef): Promise<string> {
  const file = path.join(PUBLIC_DIR, image.url);
  const ext = path.extname(file).toLowerCase();
  const storagePath = `posts/${slug}/${path.basename(file).toLowerCase()}`;
  const existing = must(
    await db
      .from("media")
      .select("id")
      .eq("bucket", "media")
      .eq("path", storagePath)
      .maybeSingle(),
    `look up media ${storagePath}`
  );
  if (existing) return existing.id;
  const body = readFileSync(file);
  const up = await db.storage.from("media").upload(storagePath, body, {
    contentType: MIME[ext],
    upsert: false,
  });
  if (up.error && !/exists/i.test(up.error.message)) {
    console.error(`Upload failed for ${storagePath}`, up.error);
    process.exit(1);
  }
  const dim = dimensions(body);
  const row = one(
    await db
      .from("media")
      .insert({
        provider: "supabase",
        bucket: "media",
        path: storagePath,
        alt: image.alt,
        mime: MIME[ext],
        size_bytes: body.length,
        width: dim?.width ?? null,
        height: dim?.height ?? null,
      })
      .select("id")
      .single(),
    `insert media ${storagePath}`
  );
  console.log(`  uploaded ${storagePath} (${dim?.width}×${dim?.height})`);
  return row.id;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

for (const p of posts) {
  const exists = must(
    await db.from("posts").select("id").eq("slug", p.slug).maybeSingle(),
    `look up ${p.slug}`
  );
  if (exists && !overwrite) {
    console.log(`skip ${p.slug} (exists; --overwrite to replace)`);
    continue;
  }
  console.log(`${exists ? "update" : "insert"} ${p.slug}`);
  const ids = new Map<string, string>();
  for (const img of p.images) ids.set(img.url, await mediaFor(p.slug, img));
  const cover: string | null = p.fm.coverImage ?? null;
  if (cover && !ids.has(cover)) {
    ids.set(cover, await mediaFor(p.slug, { url: cover, alt: p.fm.title }));
  }
  const body = placeImages(p.markdown, cover, ids);
  const facts = analyzeMarkdown(body);
  const row = {
    slug: p.slug,
    title: String(p.fm.title),
    excerpt: p.fm.excerpt ? String(p.fm.excerpt) : facts.excerpt,
    body_md: body,
    status: "published" as const,
    published_at: new Date(p.fm.date).toISOString(),
    cover_id: cover ? (ids.get(cover) ?? null) : null,
    cover_alt: p.images.find((i) => i.url === cover)?.alt ?? null,
    word_count: facts.wordCount,
    reading_time_min: facts.readingTimeMin,
    has_code: facts.hasCode,
    has_mermaid: facts.hasMermaid,
  };
  const post = exists
    ? one(
        await db
          .from("posts")
          .update(row)
          .eq("id", exists.id)
          .select("id")
          .single(),
        `update ${p.slug}`
      )
    : one(
        await db.from("posts").insert(row).select("id").single(),
        `insert ${p.slug}`
      );

  const tags: string[] = Array.isArray(p.fm.tags) ? p.fm.tags.map(String) : [];
  if (exists)
    must(
      await db.from("post_tags").delete().eq("post_id", post.id),
      "clear tags"
    );
  for (const [i, name] of tags.entries()) {
    const tagSlug = slugify(name);
    const tag = one(
      await db
        .from("tags")
        .upsert(
          {
            slug: tagSlug,
            name: name.charAt(0).toUpperCase() + name.slice(1),
            group: "topic",
          },
          { onConflict: "slug", ignoreDuplicates: true }
        )
        .select("id"),
      `tag ${tagSlug}`
    );
    const tagId =
      tag[0]?.id ??
      one(
        await db.from("tags").select("id").eq("slug", tagSlug).single(),
        `tag ${tagSlug}`
      ).id;
    must(
      await db
        .from("post_tags")
        .insert({ post_id: post.id, tag_id: tagId, sort_order: i }),
      `link tag ${tagSlug}`
    );
  }
  console.log(
    `  ${facts.wordCount} words, ${facts.readingTimeMin} min, tags: ${tags.join(", ") || "—"}`
  );
}
console.log("Done.");
