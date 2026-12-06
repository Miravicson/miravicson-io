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
  highlightsFromSummary,
  setExperienceSkills,
  setHighlightSkills,
} from "@/lib/admin/cv";
import {
  type FormState,
  failure,
  formValues,
  formValuesWithLists,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import {
  experienceSchema,
  highlightSchema,
  idListSchema,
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
  const values = formValuesWithLists(formData, ["skill_ids"]);
  const parsed = parseForm(highlightSchema, formData);
  if (!parsed.ok) return { ...parsed.state, values };
  const skillIds = idListSchema.safeParse(formData.getAll("skill_ids"));
  if (!skillIds.success) {
    return { status: "error", message: "Invalid skills.", values };
  }
  try {
    const id = await saveHighlight(parsed.data);
    await setHighlightSkills(id, parsed.data.experience_id, skillIds.data);
  } catch (error) {
    return failure(error, values);
  }
  updateTag("experiences");
  updateTag("cv");
  return {
    status: "success",
    message: parsed.data.id ? "Highlight saved." : "Highlight added.",
    // A blank form after adding; edits keep their values.
    values: parsed.data.id
      ? undefined
      : { text_md: "", metric: "", impact: "", priority: "3", skill_ids: "" },
  };
}

export async function deleteHighlightAction(formData: FormData) {
  await deleteHighlight(idFrom(formData));
  updateTag("experiences");
  updateTag("cv");
}

export async function saveRoleSkillsAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const values = formValuesWithLists(formData, ["skill_ids"]);
  const skillIds = idListSchema.safeParse(formData.getAll("skill_ids"));
  if (!skillIds.success) {
    return { status: "error", message: "Invalid skills.", values };
  }
  try {
    await setExperienceSkills(idFrom(formData, "experience_id"), skillIds.data);
  } catch (error) {
    return failure(error, values);
  }
  updateTag("experiences");
  updateTag("cv");
  return { status: "success", message: "Skills saved." };
}

export async function highlightsFromSummaryAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  let added: number;
  try {
    added = await highlightsFromSummary(idFrom(formData, "experience_id"));
  } catch (error) {
    return failure(error);
  }
  updateTag("experiences");
  updateTag("cv");
  return {
    status: "success",
    message: `Added ${added} draft highlight${added === 1 ? "" : "s"}. Edit them below.`,
  };
}
