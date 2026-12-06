import "server-only";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import type { Root as MdastRoot, Paragraph, RootContent } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import {
  type BundledLanguage,
  bundledLanguages,
  getSingletonHighlighter,
} from "shiki";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { allowedAttributes, elementName, findComponent } from "./registry.ts";

/**
 * Markdown → sanitised hast. Posts are data, never code: there is no MDX
 * compilation, raw HTML is dropped, unknown or invalid directives fall back
 * to plain text, and only registry elements and safe attributes survive.
 */

type DirectiveNode = Extract<
  RootContent,
  { type: "textDirective" | "leafDirective" | "containerDirective" }
>;
const KIND = {
  textDirective: "text",
  leafDirective: "leaf",
  containerDirective: "container",
} as const;

/** Directives → registry elements (validated), or plain-text fallbacks. */
function remarkRegistry() {
  return (tree: MdastRoot) => {
    visit(tree, (node, index, parent) => {
      if (
        node.type !== "textDirective" &&
        node.type !== "leafDirective" &&
        node.type !== "containerDirective"
      ) {
        return;
      }
      const directive = node as DirectiveNode;
      const def = findComponent(directive.name, KIND[directive.type]);
      const parsed = def?.attributes.safeParse(
        Object.fromEntries(
          Object.entries(directive.attributes ?? {}).filter(
            ([, v]) => v != null
          )
        )
      );
      if (!def || !parsed?.success) {
        if (!parent || index === undefined) return;
        parent.children.splice(index, 1, ...fallback(directive));
        return [SKIP, index];
      }
      let props: Record<string, unknown> = parsed.data;
      if (directive.type === "containerDirective") {
        // `:::callout[Title]` — the label becomes the title attribute.
        const first = directive.children[0];
        if (first?.type === "paragraph" && first.data?.directiveLabel) {
          directive.children.shift();
          if (!("title" in props) || props.title === undefined) {
            props = { ...props, title: mdastToString(first) };
          }
        }
      }
      directive.data = {
        ...directive.data,
        hName: elementName(def.name),
        hProperties: Object.fromEntries(
          Object.entries(props).filter(([, v]) => v !== undefined)
        ) as Record<string, string>,
      };
    });
  };
}

/** What an unknown/invalid directive shows instead: its text content. */
function fallback(node: DirectiveNode): RootContent[] {
  if (node.type === "textDirective") return node.children;
  if (node.type === "containerDirective") return node.children;
  const text = mdastToString(node);
  return text
    ? [
        {
          type: "paragraph",
          children: [{ type: "text", value: text }],
        } as Paragraph,
      ]
    : [];
}

/** Keep fenced-code meta (title, line highlights) through sanitising. */
function remarkCodeMeta() {
  return (tree: MdastRoot) => {
    visit(tree, "code", (node) => {
      if (node.meta) {
        node.data = { ...node.data, hProperties: { dataMeta: node.meta } };
      }
    });
  };
}

const MEDIA = ["http", "https", "media"];
const schema = {
  ...defaultSchema,
  // Headings keep their ids (TOC anchors) without the user-content- prefix
  // clash; ids are generated from text, never taken from the author.
  clobberPrefix: "",
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    ...Object.keys(allowedAttributes()),
  ],
  attributes: {
    ...defaultSchema.attributes,
    ...allowedAttributes(),
    code: [...(defaultSchema.attributes?.code ?? []), "dataMeta"],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href ?? []), "media"],
    src: MEDIA,
  },
};

// ── Code highlighting (Shiki, after sanitising) ──────────────────────────

const THEMES = { light: "github-light", dark: "github-dark" } as const;

function parseMeta(meta: string) {
  const title = /title="([^"]*)"/.exec(meta)?.[1];
  const lines = new Set<number>();
  for (const range of /\{([\d,\s-]+)\}/.exec(meta)?.[1].split(",") ?? []) {
    const [a, b] = range.trim().split("-").map(Number);
    if (!a) continue;
    for (let n = a; n <= (b || a); n++) lines.add(n);
  }
  return { title, lines, lineNumbers: /\bshowLineNumbers\b/.test(meta) };
}

function rehypeShiki() {
  return async (tree: HastRoot) => {
    const blocks: {
      node: Element;
      parent: Element | HastRoot;
      index: number;
    }[] = [];
    visit(tree, "element", (node, index, parent) => {
      const code = node.children[0];
      if (
        node.tagName === "pre" &&
        parent &&
        index !== undefined &&
        code?.type === "element" &&
        code.tagName === "code"
      ) {
        blocks.push({ node, parent: parent as Element | HastRoot, index });
        return SKIP;
      }
    });
    if (!blocks.length) return;
    const highlighter = await getSingletonHighlighter({
      themes: Object.values(THEMES),
    });
    for (const { node, parent, index } of blocks) {
      const code = node.children[0] as Element;
      const raw =
        (code.children[0] as { value?: string } | undefined)?.value ?? "";
      const text = raw.replace(/\n$/, "");
      const cls = (code.properties.className as string[] | undefined) ?? [];
      const requested =
        cls.find((c) => c.startsWith("language-"))?.slice(9) ?? "";
      const lang = requested in bundledLanguages ? requested : "text";
      if (lang !== "text")
        await highlighter.loadLanguage(lang as BundledLanguage);
      const meta = parseMeta(String(code.properties.dataMeta ?? ""));
      const highlighted = highlighter.codeToHast(text, {
        lang,
        themes: THEMES,
        defaultColor: false,
        transformers: [
          {
            line(line, n) {
              if (meta.lines.has(n)) this.addClassToHast(line, "highlighted");
            },
            pre(pre) {
              if (meta.lineNumbers) this.addClassToHast(pre, "line-numbers");
            },
          },
        ],
      });
      const wrapper: Element = {
        type: "element",
        tagName: "x-code",
        properties: {
          title: meta.title,
          lang: requested || undefined,
          code: text,
        },
        children: highlighted.children as ElementContent[],
      };
      parent.children[index] = wrapper;
    }
  };
}

/**
 * Images render as <figure>, which can't sit inside a <p> (invalid HTML and a
 * hydration error). Markdown puts every image in a paragraph, so lift them
 * out: `text ![img] more` becomes <p>text</p> <img> <p>more</p>.
 */
function rehypeLiftImages() {
  const isBlank = (n: ElementContent) =>
    n.type === "text" && n.value.trim() === "";
  const lift = (children: ElementContent[]): ElementContent[] =>
    children.flatMap((node): ElementContent[] => {
      if (node.type !== "element") return [node];
      if (node.tagName !== "p") {
        node.children = lift(node.children);
        return [node];
      }
      if (
        !node.children.some((c) => c.type === "element" && c.tagName === "img")
      ) {
        return [node];
      }
      const out: ElementContent[] = [];
      let run: ElementContent[] = [];
      const flush = () => {
        // Drop the spaces next to a lifted image; keep real text.
        while (run.length && isBlank(run[0])) run.shift();
        while (run.length && isBlank(run[run.length - 1])) run.pop();
        if (run.length) out.push({ ...node, children: run });
        run = [];
      };
      for (const c of node.children) {
        if (c.type === "element" && c.tagName === "img") {
          flush();
          out.push(c);
        } else run.push(c);
      }
      flush();
      return out;
    });
  return (tree: HastRoot) => {
    tree.children = lift(
      tree.children as ElementContent[]
    ) as HastRoot["children"];
  };
}

/** Plain text of a hast node. */
export function hastText(node: HastRoot | ElementContent): string {
  if (node.type === "text") return node.value;
  if ("children" in node) {
    return (node.children as ElementContent[]).map(hastText).join("");
  }
  return "";
}

/** `Some Heading!` → `some-heading`. */
export function slugify(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

const HEADINGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

/**
 * Ids on headings, so the table of contents (and readers) can link to them.
 * Runs after sanitising, and the ids come from the heading text only.
 */
function rehypeHeadingIds() {
  return (tree: HastRoot) => {
    const seen = new Map<string, number>();
    visit(tree, "element", (node) => {
      if (!HEADINGS.has(node.tagName)) return;
      const base = slugify(hastText(node));
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      node.properties.id = n ? `${base}-${n}` : base;
    });
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkDirective)
  .use(remarkRegistry)
  .use(remarkCodeMeta)
  .use(remarkRehype)
  .use(rehypeSanitize, schema)
  .use(rehypeLiftImages)
  .use(rehypeHeadingIds)
  .use(rehypeShiki);

export async function markdownToHast(markdown: string): Promise<HastRoot> {
  return (await processor.run(processor.parse(markdown))) as HastRoot;
}

export interface TocEntry {
  id: string;
  text: string;
  depth: 2 | 3;
}

/**
 * Table of contents: the post's level 2 and 3 headings (Markdown `##` and
 * `###`; a `#` renders as h2 on the page, so it counts as level 2).
 */
export function tocOf(tree: HastRoot): TocEntry[] {
  const out: TocEntry[] = [];
  visit(tree, "element", (node) => {
    const depth = { h1: 2, h2: 2, h3: 3 }[node.tagName] as 2 | 3 | undefined;
    if (!depth) return;
    out.push({ id: String(node.properties.id), text: hastText(node), depth });
  });
  return out;
}

/** Media ids referenced by images in a rendered tree. */
export function mediaIdsIn(tree: HastRoot): string[] {
  const ids = new Set<string>();
  visit(tree, "element", (node) => {
    const src = node.properties.src;
    if (
      (node.tagName === "img" || node.tagName === elementName("image")) &&
      typeof src === "string" &&
      src.startsWith("media:")
    ) {
      ids.add(src.slice(6).toLowerCase());
    }
  });
  return [...ids];
}
