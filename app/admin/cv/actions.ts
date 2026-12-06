"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { deleteCvItem, saveCvItem } from "@/lib/admin/cv";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { CV_SECTIONS, type CvSection } from "@/lib/admin/schemas";

const section = z.enum(Object.keys(CV_SECTIONS) as [CvSection, ...CvSection[]]);

const LABEL: Record<CvSection, string> = {
  education: "Education",
  certifications: "Certification",
  awards: "Award",
  languages: "Language",
  volunteering: "Volunteering",
};

/** Bound per section: saveCvItemAction.bind(null, "education"). */
export async function saveCvItemAction(
  table: CvSection,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const t = section.parse(table);
  const parsed = parseForm(CV_SECTIONS[t], formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveCvItem(t, parsed.data as never);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("cv");
  const isNew = !formData.get("id");
  return {
    status: "success",
    message: `${LABEL[t]} ${isNew ? "added" : "saved"}.`,
  };
}

export async function deleteCvItemAction(table: CvSection, formData: FormData) {
  await deleteCvItem(section.parse(table), idFrom(formData));
  updateTag("cv");
}
