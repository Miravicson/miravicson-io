"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import {
  createPost,
  deletePost,
  restoreRevision,
  savePost,
} from "@/lib/admin/posts";
import { postCreateSchema, postSchema } from "@/lib/admin/schemas";

/** Public post pages read through these tags (lib/content/posts). */
function refreshPost(...slugs: string[]) {
  updateTag("posts");
  for (const slug of new Set(slugs)) updateTag(`post:${slug}`);
}

export async function createPostAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(postCreateSchema, formData);
  if (!parsed.ok) return parsed.state;
  let id: string;
  try {
    id = await createPost(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  redirect(`/admin/posts/${id}?created=1`);
}

const tagIdsSchema = z.array(z.uuid()).max(50);

export async function savePostAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const tagIds = tagIdsSchema.safeParse(formData.getAll("tag_ids"));
  const values = {
    ...formValues(formData),
    tag_ids: formData.getAll("tag_ids").map(String).join(","),
  };
  const parsed = parseForm(postSchema, formData);
  if (!parsed.ok) {
    return { ...parsed.state, values };
  }
  if (!tagIds.success) {
    return { status: "error", message: "Invalid topics.", values };
  }
  let slugs: { oldSlug: string; slug: string };
  try {
    slugs = await savePost(parsed.data, tagIds.data);
  } catch (error) {
    return failure(error, values);
  }
  refreshPost(slugs.oldSlug, slugs.slug);
  return {
    status: "success",
    message:
      slugs.oldSlug !== slugs.slug
        ? `Saved. The old address /articles/${slugs.oldSlug} now redirects here.`
        : "Saved.",
  };
}

export async function deletePostAction(formData: FormData) {
  const slug = await deletePost(idFrom(formData));
  refreshPost(slug);
  redirect("/admin/posts?deleted=1");
}

export async function restoreRevisionAction(formData: FormData) {
  const postId = idFrom(formData, "post_id");
  const slug = await restoreRevision(postId, idFrom(formData, "revision_id"));
  refreshPost(slug);
  redirect(`/admin/posts/${postId}?restored=1`);
}
