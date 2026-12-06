import { createClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "./limits";
import { createSupabaseStorageProvider } from "./supabase";

/**
 * Browser-side uploads for the admin. The browser client carries the admin's
 * session, and the storage RLS policies allow writes only for admins, so the
 * file goes straight to Storage without passing through a Server Action
 * (Vercel limits request bodies to 4.5 MB).
 */
function provider() {
  return createSupabaseStorageProvider(createClient());
}

export async function uploadMediaFile(
  file: File,
  path: string,
  contentType: string
) {
  return provider().upload({ bucket: MEDIA_BUCKET, path, file, contentType });
}

/** Best-effort cleanup when registering an upload fails. */
export async function removeMediaFile(path: string) {
  try {
    await provider().remove([{ bucket: MEDIA_BUCKET, path }]);
  } catch {
    // The file stays orphaned in the bucket; harmless, and listed nowhere.
  }
}
