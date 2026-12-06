"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  deleteExperience,
  deleteHighlight,
  saveExperience,
  saveHighlight,
  saveOrganization,
} from "@/lib/admin/content";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import {
  experienceSchema,
  highlightSchema,
  organizationSchema,
} from "@/lib/admin/schemas";

export async function saveExperienceAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(experienceSchema, formData);
  if (!parsed.ok) return parsed.state;
  let id: string;
  try {
    id = await saveExperience(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("experiences");
  if (!parsed.data.id) redirect(`/admin/experience/${id}?created=1`);
  return { status: "success", message: "Role saved." };
}

export async function deleteExperienceAction(formData: FormData) {
  await deleteExperience(idFrom(formData));
  updateTag("experiences");
  redirect("/admin/experience");
}

export async function saveOrganizationAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(organizationSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveOrganization(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("experiences");
  return { status: "success", message: "Organisation saved." };
}

export async function saveHighlightAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(highlightSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveHighlight(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("experiences");
  return {
    status: "success",
    message: parsed.data.id ? "Highlight saved." : "Highlight added.",
  };
}

export async function deleteHighlightAction(formData: FormData) {
  await deleteHighlight(idFrom(formData));
  updateTag("experiences");
}
