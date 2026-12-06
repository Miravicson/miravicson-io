import { z } from "zod";

const MEDIA_REF =
  /^media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * `::image{src="media:<id>" caption="…" size="wide"}` — a figure from the
 * media library. Plain Markdown images (`![alt](media:<id> "caption")`) work
 * too; this form adds a size and keeps the reference unescaped.
 */
export const image = {
  name: "image",
  kind: "leaf",
  description: "Image from the media library, with an optional caption.",
  example: '::image{src="media:<id>" caption="A caption" size="wide"}',
  attributes: z
    .object({
      src: z
        .string()
        .refine(
          (v) => MEDIA_REF.test(v) || /^https:\/\//.test(v),
          "Use media:<id> or an https:// URL."
        ),
      alt: z.string().max(300).optional(),
      caption: z.string().max(500).optional(),
      size: z.enum(["inline", "wide", "full"]).default("inline"),
    })
    .strict(),
} as const;
