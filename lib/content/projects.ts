import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { MEDIA_COLUMNS, urlOrNull } from "./media";
import type { Project } from "./types";

/** Visible projects in display order (RLS hides the rest). */
export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheTag("projects");
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("projects")
    .select(
      `slug, title, url, is_featured, image:image_id(${MEDIA_COLUMNS}), cover:cover_image_id(${MEDIA_COLUMNS})`
    )
    .order("sort_order");
  if (error) throw new Error(`Could not load projects: ${error.message}`);

  return data.map((p) => {
    const imageUrl = urlOrNull(p.image);
    return {
      slug: p.slug,
      title: p.title,
      url: p.url,
      imageUrl,
      coverUrl: urlOrNull(p.cover) ?? imageUrl,
      isFeatured: p.is_featured,
    };
  });
}

export async function getFeaturedProjects(): Promise<Project[]> {
  return (await getProjects()).filter((p) => p.isFeatured);
}
