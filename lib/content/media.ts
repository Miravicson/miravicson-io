import type { MediaLocation } from "@/lib/storage";
import { mediaUrl } from "@/lib/storage";

/** Columns needed to build a URL; use in PostgREST embeds. */
export const MEDIA_COLUMNS = "provider, bucket, path, external_url";

export function urlOrNull(media: MediaLocation | null | undefined) {
  return media ? mediaUrl(media) : null;
}
