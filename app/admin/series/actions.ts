"use server";

import { updateTag } from "next/cache";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { deleteSeries, saveSeries } from "@/lib/admin/posts";
import { seriesSchema } from "@/lib/admin/schemas";

export async function saveSeriesAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(seriesSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveSeries(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("posts");
  return {
    status: "success",
    message: parsed.data.id ? "Series saved." : "Series added.",
    values: parsed.data.id
      ? undefined
      : { title: "", slug: "", description_md: "", cover_id: "" },
  };
}

export async function deleteSeriesAction(formData: FormData) {
  await deleteSeries(idFrom(formData));
  updateTag("posts");
}
