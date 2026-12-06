/**
 * Facts about a post body, stored on save (posts.word_count, …). Pure and
 * free of `@/` imports, so the migration script can use it too.
 */
import type { Root, RootContent } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

const WORDS_PER_MINUTE = 225;

export interface PostFacts {
  wordCount: number;
  readingTimeMin: number;
  hasCode: boolean;
  hasMermaid: boolean;
  /** First paragraph as plain text, at most 200 characters. */
  excerpt: string;
  /** Level 2–3 headings, for a table of contents. */
  headings: { depth: number; text: string }[];
}

export function analyzeMarkdown(markdown: string): PostFacts {
  const tree = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .parse(markdown) as Root;
  let words = 0;
  let hasCode = false;
  let hasMermaid = false;
  const headings: PostFacts["headings"] = [];
  visit(tree, (node: Root | RootContent) => {
    if (node.type === "text" || node.type === "inlineCode") {
      words += node.value.split(/\s+/).filter(Boolean).length;
    }
    if (node.type === "code") {
      hasCode = true;
      if (node.lang === "mermaid") hasMermaid = true;
      else words += node.value.split(/\s+/).filter(Boolean).length;
    }
    if (node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
      headings.push({ depth: node.depth, text: mdastToString(node) });
    }
  });
  const first = tree.children.find((n) => n.type === "paragraph");
  const text = first ? mdastToString(first).replace(/\s+/g, " ").trim() : "";
  const excerpt =
    text.length <= 200 ? text : `${text.slice(0, 197).replace(/\s+\S*$/, "")}…`;
  return {
    wordCount: words,
    readingTimeMin: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    hasCode,
    hasMermaid,
    excerpt,
    headings,
  };
}
