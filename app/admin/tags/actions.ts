"use server";

import { updateTag } from "next/cache";
import { deleteCvTag, saveCvTag } from "@/lib/admin/cv";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { cvTagSchema } from "@/lib/admin/schemas";

// Domains and categories are read with skills and by the CV.
function refresh() {
  updateTag("skills");
  updateTag("cv");
}

export async function saveCvTagAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(cvTagSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveCvTag(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  refresh();
  return {
    status: "success",
    message: parsed.data.id ? "Tag saved." : "Tag added.",
    values: parsed.data.id
      ? undefined
      : { name: "", slug: "", description: "", group: parsed.data.group },
  };
}

export async function deleteCvTagAction(formData: FormData) {
  await deleteCvTag(idFrom(formData));
  refresh();
}
