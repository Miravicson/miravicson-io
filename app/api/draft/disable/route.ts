import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

/** Leaves draft preview and returns to the post's public page (POST only). */
export async function POST(request: NextRequest) {
  (await draftMode()).disable();
  const form = await request.formData();
  const slug = String(form.get("slug") ?? "");
  redirect(
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? `/articles/${slug}` : "/articles"
  );
}
