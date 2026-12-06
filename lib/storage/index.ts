import { supabasePublicUrl } from "./supabase";
import type { MediaLocation } from "./types";

export { createSupabaseStorageProvider, supabasePublicUrl } from "./supabase";
export type * from "./types";

const MEDIA_REF =
  /^media:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** `media:<uuid>` → `<uuid>`, or null if the string is not a media reference. */
export function parseMediaRef(ref: string): string | null {
  return MEDIA_REF.exec(ref.trim())?.[1]?.toLowerCase() ?? null;
}

export function toMediaRef(id: string) {
  return `media:${id}`;
}

/**
 * The URL for a `media` row, whatever provider holds it. This is the only
 * place that turns a media row into a URL, so moving files between providers
 * (Cloudinary → Supabase → S3) never requires editing content.
 */
export function mediaUrl(media: MediaLocation): string {
  switch (media.provider) {
    case "external":
      if (!media.external_url) {
        throw new Error("External media row is missing external_url.");
      }
      return media.external_url;
    case "supabase":
      if (!media.bucket || !media.path) {
        throw new Error("Supabase media row is missing bucket or path.");
      }
      return supabasePublicUrl({ bucket: media.bucket, path: media.path });
    case "s3":
      throw new Error(
        "The s3 storage provider is not configured yet (see CMS_PLAN.md Portability)."
      );
  }
}
