import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { TechStackItem } from "./types";

/** Skills flagged for the About page's "Tech Stack" grid. */
export async function getTechStack(): Promise<TechStackItem[]> {
  "use cache";
  cacheTag("skills");
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("skills")
    .select("slug, name, icon")
    .eq("show_in_tech_stack", true)
    .order("sort_order");
  if (error) throw new Error(`Could not load the tech stack: ${error.message}`);

  return data;
}
