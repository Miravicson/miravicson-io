import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { StorageProvider, StoredObject } from "./types";

function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

/** Public URL of an object in a public Supabase Storage bucket. No client needed. */
export function supabasePublicUrl({ bucket, path }: StoredObject) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL must be set to build media URLs."
    );
  }
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodePath(path)}`;
}

/**
 * Supabase Storage provider. Pass a client that carries the admin's session
 * (browser client in /admin, or the cookie-based server client): writes are
 * allowed by the storage RLS policies only when `is_admin()` is true.
 */
export function createSupabaseStorageProvider(
  client: SupabaseClient<Database>
): StorageProvider {
  return {
    name: "supabase",

    publicUrl: supabasePublicUrl,

    async upload({ bucket, path, file, contentType, upsert = false }) {
      const { data, error } = await client.storage
        .from(bucket)
        .upload(path, file, { contentType, upsert });
      if (error) throw new Error(`Upload failed: ${error.message}`);
      return { bucket, path: data.path };
    },

    async remove(objects) {
      const byBucket = new Map<string, string[]>();
      for (const { bucket, path } of objects) {
        byBucket.set(bucket, [...(byBucket.get(bucket) ?? []), path]);
      }
      for (const [bucket, paths] of byBucket) {
        const { error } = await client.storage.from(bucket).remove(paths);
        if (error) throw new Error(`Delete failed: ${error.message}`);
      }
    },

    async createSignedUploadUrl({ bucket, path }) {
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUploadUrl(path);
      if (error) {
        throw new Error(`Could not create upload URL: ${error.message}`);
      }
      return {
        bucket,
        path: data.path,
        url: data.signedUrl,
        token: data.token,
      };
    },
  };
}
