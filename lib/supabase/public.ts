import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Cookie-less, read-only client for public content.
 *
 * It uses the publishable key with no user session, so RLS only exposes
 * published / visible rows. Because it never touches cookies it can be used
 * inside `"use cache"` functions (which can't read cookies).
 *
 * Only `lib/content/*` should call this. Pages and components never import
 * Supabase directly (see CMS_PLAN.md "Layering rule").
 */
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set to read content."
    );
  }

  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
