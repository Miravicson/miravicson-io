"use server";

import { updateTag } from "next/cache";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { deleteTopic, saveTopic } from "@/lib/admin/posts";
import { topicSchema } from "@/lib/admin/schemas";

// Topic names are embedded in post queries (lib/content/posts).
export async function saveTopicAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(topicSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveTopic(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("posts");
  return {
    status: "success",
    message: parsed.data.id ? "Topic saved." : "Topic added.",
    // A blank form after adding; edits keep their values.
    values: parsed.data.id
      ? undefined
      : { name: "", slug: "", description: "" },
  };
}

export async function deleteTopicAction(formData: FormData) {
  await deleteTopic(idFrom(formData));
  updateTag("posts");
}
