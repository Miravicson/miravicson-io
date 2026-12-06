import type { Components } from "hast-util-to-jsx-runtime";
import Link from "next/link";
import type { ComponentProps } from "react";
import type { MediaItem } from "@/lib/content/media";
import { Callout } from "./components/callout/render";
import { CodeBlock } from "./components/code/render";
import { Highlight } from "./components/highlight/render";
import { Figure } from "./components/image/render";
import { elementName } from "./registry";

const text = "leading-[1.7] text-[1.125rem] text-paragraph-text";
const list = `my-[1.5rem] leading-[1.9] text-[1.125rem] text-paragraph-text pl-[1.5rem] [&_p]:m-0`;

/**
 * Element → component map for a post body: standard Markdown elements (the
 * old Article* components) and registry elements (`x-<name>`).
 */
export function blogComponents(
  media: Record<string, MediaItem>
): Partial<Components> {
  return {
    p: (props) => <p className={`m-0 ${text}`} {...props} />,
    h1: (props) => (
      <h2
        className="mt-[2.5em] mb-[0.5em] text-[1.25rem] font-medium leading-[1.4em]"
        {...props}
      />
    ),
    h2: (props) => (
      <h2
        className="mt-[2.5em] mb-[0.5em] text-[1.125rem] font-medium leading-[1.4em]"
        {...props}
      />
    ),
    h3: (props) => (
      <h3
        className="mt-[2em] mb-[0.5em] text-[1rem] font-medium leading-[1.4em]"
        {...props}
      />
    ),
    h4: (props) => (
      <h4
        className="mt-[1.5em] mb-[0.5em] text-[1rem] font-medium"
        {...props}
      />
    ),
    ul: (props) => <ul className={`list-disc ${list}`} {...props} />,
    ol: (props) => <ol className={`list-decimal ${list}`} {...props} />,
    blockquote: (props) => (
      <blockquote
        className={`my-[2rem] border-l-4 border-secondary-text pl-5 italic ${text}`}
        {...props}
      />
    ),
    a: ({ href = "", ...props }: ComponentProps<"a">) =>
      href.startsWith("/") ? (
        <Link href={href} className="underline underline-offset-4" {...props} />
      ) : (
        <a
          href={href}
          className="underline underline-offset-4"
          rel="noreferrer"
          target="_blank"
          {...props}
        />
      ),
    code: (props) => (
      <code
        className="rounded bg-very-subdued px-1 py-0.5 font-special text-[0.9em]"
        {...props}
      />
    ),
    hr: () => <hr className="my-[3rem] border-secondary-text/30" />,
    table: (props) => (
      <div className="my-[2rem] overflow-x-auto">
        <table
          className="w-full border-collapse text-left text-[1rem] text-paragraph-text [&_td]:border-b [&_td]:px-3 [&_td]:py-2 [&_th]:border-b-2 [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium"
          {...props}
        />
      </div>
    ),
    img: ({ src, alt, title }: ComponentProps<"img">) => (
      <Figure
        src={typeof src === "string" ? src : undefined}
        alt={alt}
        caption={title}
        media={media}
      />
    ),
    [elementName("highlight")]: Highlight,
    [elementName("image")]: (
      props: Omit<ComponentProps<typeof Figure>, "media">
    ) => <Figure {...props} media={media} />,
    [elementName("callout")]: Callout,
    "x-code": CodeBlock,
  } as Partial<Components>;
}
