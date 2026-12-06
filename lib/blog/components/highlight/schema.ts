import { z } from "zod";

/** `:highlight[text]` — an emphasised phrase (replaces ArticleHighlight). */
export const highlight = {
  name: "highlight",
  kind: "text",
  description: "Emphasised phrase, set in the monospace italic.",
  example: ":highlight[Eat that frog]",
  attributes: z.object({}).strict(),
} as const;
