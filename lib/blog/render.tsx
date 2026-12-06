import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { cacheLife } from "next/cache";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { getMediaByIds } from "@/lib/content/media";
import styles from "./article.module.css";
import { blogComponents } from "./components";
import { markdownToHast, mediaIdsIn } from "./pipeline";

/**
 * Markdown → highlighted HAST, cached by the Markdown itself (a pure
 * function, so no tag is needed). Also required: Shiki's tokenizer reads
 * Date.now() for its time limit, which Cache Components rejects while
 * prerendering outside a cache.
 */
async function bodyTree(markdown: string) {
  "use cache";
  cacheLife("max");
  return markdownToHast(markdown);
}

/** Renders a post body (Markdown) on the server. */
export async function PostBody({ markdown }: { markdown: string }) {
  const tree = await bodyTree(markdown);
  const media = await getMediaByIds(mediaIdsIn(tree));
  return (
    <div className={styles.body}>
      {toJsxRuntime(tree, {
        Fragment,
        jsx,
        jsxs,
        components: blogComponents(media),
      })}
    </div>
  );
}
