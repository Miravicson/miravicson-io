import { z } from "zod";

/** `:::callout{type="tip" title="…"}` … `:::` — an admonition box. */
export const callout = {
  name: "callout",
  kind: "container",
  description: "Note, tip, warning or danger box around any content.",
  example: ':::callout{type="tip" title="Good to know"}\nText…\n:::',
  attributes: z
    .object({
      type: z.enum(["note", "tip", "warning", "danger"]).default("note"),
      title: z.string().max(120).optional(),
    })
    .strict(),
} as const;
