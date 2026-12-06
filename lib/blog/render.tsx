import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { getMediaByIds } from "@/lib/content/media";
import styles from "./article.module.css";
import { blogComponents } from "./components";
import { mediaIdsIn } from "./pipeline";
import { bodyTree } from "./tree";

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
