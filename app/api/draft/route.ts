import { draftMode } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";

/**
 * Draft preview (CMS_PLAN.md Phase 4): /api/draft?id=<post id>.
 * Admin only. Turns draft mode on for this browser and opens the post's
 * public page, which then reads the saved post (drafts included) through
 * the admin's session. The redirect target comes from the database, never
 * from the query string.
 */
export async function GET(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const id = z.uuid().safeParse(request.nextUrl.searchParams.get("id"));
  if (!id.success) notFound();
  const { data: post } = await supabase
    .from("posts")
    .select("slug")
    .eq("id", id.data)
    .maybeSingle();
  if (!post) notFound();
  (await draftMode()).enable();
  redirect(`/articles/${post.slug}`);
}
