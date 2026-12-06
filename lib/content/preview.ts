import "server-only";
import { draftMode } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { queryPost } from "./posts";
import type { PostDetail } from "./types";

/**
 * Draft preview (CMS_PLAN.md Phase 4). Only /api/draft turns draft mode on,
 * and only for the admin. Even then, drafts are read with the visitor's own
 * session, so RLS shows them to the admin and to nobody else.
 */
export async function isPreview() {
  return (await draftMode()).isEnabled;
}

/** Any post the current session can read, uncached (draft mode only). */
export async function getPostPreview(slug: string): Promise<PostDetail | null> {
  return queryPost(await createClient(), slug);
}
