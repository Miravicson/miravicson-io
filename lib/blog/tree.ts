import "server-only";
import { cacheLife } from "next/cache";
import { markdownToHast, type TocEntry, tocOf } from "./pipeline";

/**
 * Markdown → highlighted hast, cached by the Markdown itself (a pure
 * function, so no tag is needed). Also required: Shiki's tokenizer reads
 * Date.now() for its time limit, which Cache Components rejects while
 * prerendering outside a cache.
 */
export async function bodyTree(markdown: string) {
  "use cache";
  cacheLife("max");
  return markdownToHast(markdown);
}

/** The post's table of contents (level 2 and 3 headings, with their ids). */
export async function postToc(markdown: string): Promise<TocEntry[]> {
  return tocOf(await bodyTree(markdown));
}
