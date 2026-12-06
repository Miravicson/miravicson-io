import "server-only";
import type { Element, ElementContent, Root } from "hast";
import { toHtml } from "hast-util-to-html";
import { getMediaByIds, type MediaItem } from "@/lib/content/media";
import { mediaIdsIn } from "./pipeline";
import { elementName } from "./registry";
import { bodyTree } from "./tree";

const el = (
  tagName: string,
  properties: Element["properties"],
  children: ElementContent[] = []
): Element => ({ type: "element", tagName, properties, children });
const text = (value: string): ElementContent => ({ type: "text", value });

const CALLOUT_LABEL: Record<string, string> = {
  note: "Note",
  tip: "Tip",
  warning: "Warning",
  danger: "Danger",
};

/**
 * Rewrites the page tree into plain HTML that feed readers understand:
 * custom elements become standard ones, images and links get absolute URLs,
 * and code blocks lose the site's highlighting (readers don't have its CSS).
 */
function toPlain(
  node: ElementContent,
  media: Record<string, MediaItem>,
  base: string
): ElementContent[] {
  if (node.type !== "element") return [node];
  const kids = () => node.children.flatMap((c) => toPlain(c, media, base));
  const p = node.properties;
  const absolute = (url: unknown) =>
    typeof url !== "string"
      ? undefined
      : url.startsWith("/")
        ? `${base}${url}`
        : url;

  const figure = (src: unknown, alt: unknown, caption: unknown) => {
    const ref = typeof src === "string" ? src : "";
    const item = ref.startsWith("media:")
      ? media[ref.slice(6).toLowerCase()]
      : undefined;
    const url = item?.url ?? (ref.startsWith("https://") ? ref : null);
    if (!url) return [];
    const note = (caption as string | undefined) ?? item?.caption ?? undefined;
    return [
      el("figure", {}, [
        el("img", { src: url, alt: (alt as string) || item?.alt || "" }),
        ...(note ? [el("figcaption", {}, [text(note)])] : []),
      ]),
    ];
  };

  switch (node.tagName) {
    case elementName("highlight"):
      return [el("mark", {}, kids())];
    case elementName("callout"): {
      const label = String(p.title || CALLOUT_LABEL[String(p.type)] || "Note");
      return [
        el("aside", {}, [
          el("p", {}, [el("strong", {}, [text(label)])]),
          ...kids(),
        ]),
      ];
    }
    case elementName("image"):
      return figure(p.src, p.alt, p.caption);
    case "img":
      return figure(p.src, p.alt, p.title);
    case "x-code":
      return [
        ...(p.title
          ? [el("p", {}, [el("code", {}, [text(String(p.title))])])]
          : []),
        el("pre", {}, [el("code", {}, [text(String(p.code ?? ""))])]),
      ];
    case "a":
      return [el("a", { ...p, href: absolute(p.href) }, kids())];
    default:
      return [el(node.tagName, node.properties, kids())];
  }
}

/** A post body as standalone HTML, for RSS and JSON Feed. */
export async function postHtml(markdown: string, base: string) {
  const tree = await bodyTree(markdown);
  const media = await getMediaByIds(mediaIdsIn(tree));
  const plain: Root = {
    type: "root",
    children: tree.children.flatMap((c) =>
      c.type === "doctype" ? [] : toPlain(c as ElementContent, media, base)
    ) as Root["children"],
  };
  return toHtml(plain);
}
