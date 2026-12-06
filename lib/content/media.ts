import { cacheLife, cacheTag } from "next/cache";
import type { MediaLocation } from "@/lib/storage";
import { mediaUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";

/** Columns needed to build a URL; use in PostgREST embeds. */
export const MEDIA_COLUMNS = "provider, bucket, path, external_url";

export function urlOrNull(media: MediaLocation | null | undefined) {
  return media ? mediaUrl(media) : null;
}

export interface MediaItem {
  id: string;
  url: string;
  alt: string;
  caption: string | null;
  width: number | null;
  height: number | null;
}

/** Media rows by id, for images inside posts. Unknown ids are omitted. */
export async function getMediaByIds(
  ids: string[]
): Promise<Record<string, MediaItem>> {
  "use cache";
  cacheTag("media");
  cacheLife("max");
  if (!ids.length) return {};
  const { data, error } = await createPublicClient()
    .from("media")
    .select(`id, alt, caption, width, height, ${MEDIA_COLUMNS}`)
    .in("id", ids);
  if (error) throw new Error(`Could not load media: ${error.message}`);
  return Object.fromEntries(
    data.map((m) => [
      m.id,
      {
        id: m.id,
        url: mediaUrl(m),
        alt: m.alt,
        caption: m.caption,
        width: m.width,
        height: m.height,
      },
    ])
  );
}
