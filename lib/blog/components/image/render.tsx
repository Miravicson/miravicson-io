import Image from "next/image";
import type { MediaItem } from "@/lib/content/media";
import { cn } from "@/lib/utils";

const SIZE = {
  // Full-bleed on phones, column width from ssm up (as ArticleImage was).
  inline: "w-[100vw] relative left-[-1rem] ssm:left-0 ssm:w-full",
  // From bmd up, grows left into the (empty) date gutter beside the column.
  wide: "w-[100vw] relative left-[-1rem] ssm:left-0 ssm:w-full bmd:-ml-48 bmd:w-[calc(100%+12rem)] bmd:max-w-none",
  full: "full-page-width",
} as const;

export interface FigureProps {
  src?: string;
  alt?: string;
  caption?: string;
  size?: keyof typeof SIZE;
  /** Rendered as the page's main image (eager loading). */
  priority?: boolean;
  /** An already-resolved image (e.g. the post cover); skips the lookup. */
  item?: Pick<MediaItem, "url" | "alt" | "width" | "height"> & {
    caption?: string | null;
  };
  className?: string;
  media: Record<string, MediaItem>;
}

/**
 * `::image{…}`, `![alt](src "caption")` and the post cover. `media:<id>`
 * sources come from the media library with their stored dimensions; other
 * https images are shown as they are.
 */
export function Figure({
  src,
  alt,
  caption,
  size = "inline",
  priority,
  item: resolved,
  className,
  media,
}: FigureProps) {
  if (!src && !resolved) return null;
  const item =
    resolved ??
    (src?.startsWith("media:") ? media[src.slice(6).toLowerCase()] : undefined);
  if (src?.startsWith("media:") && !item) return null;
  const text = alt || item?.alt || "";
  const note = caption ?? item?.caption ?? undefined;
  return (
    <figure className={cn("my-[2rem]", SIZE[size] ?? SIZE.inline, className)}>
      {item?.width && item.height ? (
        <Image
          src={item.url}
          alt={text}
          width={item.width}
          height={item.height}
          priority={priority}
          sizes="(min-width: 992px) 75vw, 100vw"
          className="h-auto w-full"
        />
      ) : (
        // Unknown size (external image or a row without dimensions).
        // biome-ignore lint/performance/noImgElement: no stored dimensions
        <img
          src={item?.url ?? src}
          alt={text}
          loading={priority ? "eager" : "lazy"}
          className="h-auto w-full"
        />
      )}
      {note ? (
        <figcaption className="mt-2 px-4 text-sm text-secondary-text ssm:px-0">
          {note}
        </figcaption>
      ) : null}
    </figure>
  );
}
