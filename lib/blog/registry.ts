/**
 * The blog component registry: every custom element a post can use, with
 * its Markdown form and attribute schema. It drives the renderer's directive
 * handling and sanitiser allow-list (lib/blog/pipeline.ts), and later the
 * editor's insert menu.
 *
 * Adding a component: create lib/blog/components/<name>/schema.ts and a
 * render.tsx, list the schema here and the renderer in components.tsx.
 *
 * Kept free of `@/` imports so scripts (node --experimental-strip-types) can
 * use it.
 */
import { callout } from "./components/callout/schema.ts";
import { highlight } from "./components/highlight/schema.ts";
import { image } from "./components/image/schema.ts";

export const BLOG_COMPONENTS = [highlight, image, callout] as const;

export type BlogComponent = (typeof BLOG_COMPONENTS)[number];
export type DirectiveKind = BlogComponent["kind"];

/** The hast element name a directive renders as (e.g. `x-callout`). */
export const elementName = (name: string) => `x-${name}`;

export function findComponent(name: string, kind: DirectiveKind) {
  return BLOG_COMPONENTS.find((c) => c.name === name && c.kind === kind);
}

/** Attribute names each custom element may carry (sanitiser allow-list). */
export function allowedAttributes(): Record<string, string[]> {
  return Object.fromEntries(
    BLOG_COMPONENTS.map((c) => [
      elementName(c.name),
      Object.keys(c.attributes.shape),
    ])
  );
}
