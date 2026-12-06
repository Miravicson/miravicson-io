"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type FormState,
  failure,
  formValues,
  parseForm,
} from "@/lib/admin/form";
import { deleteMedia, registerUpload, saveMediaMeta } from "@/lib/admin/media";
import { optionalText, requiredText } from "@/lib/admin/schemas";

// Pages that show media read it through these tags: lib/content embeds
// media in the profile and projects queries, and posts use getMediaByIds.
function refreshPublicMedia() {
  updateTag("profile");
  updateTag("projects");
  updateTag("media");
}

const uploadSchema = z.object({
  path: z.string().max(300),
  alt: requiredText(300),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
});

/** Called by the uploader after the browser has put the file in Storage. */
export async function registerUploadAction(
  input: z.input<typeof uploadSchema>
): Promise<{ id?: string; error?: string }> {
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid upload." };
  }
  try {
    return { id: await registerUpload(parsed.data) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Upload failed." };
  }
}

const metaSchema = z.object({
  id: z.uuid(),
  alt: requiredText(300),
  caption: optionalText(1000),
});

export async function saveMediaMetaAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(metaSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveMediaMeta(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  refreshPublicMedia();
  return { status: "success", message: "Saved." };
}

export async function deleteMediaAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { status: "error", message: "Invalid id." };
  let cleanupFailed = false;
  try {
    ({ cleanupFailed } = await deleteMedia(id.data));
  } catch (error) {
    return failure(error);
  }
  refreshPublicMedia();
  redirect(`/admin/media?deleted=${cleanupFailed ? "orphan" : "1"}`);
}
