"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { type IconMatch, searchIcons } from "@/components/icons/ref-icon";
import { adminClient } from "@/lib/admin/auth";
import { deleteSkill, saveSkill } from "@/lib/admin/content";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { skillSchema } from "@/lib/admin/schemas";

export async function saveSkillAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(skillSchema, formData);
  if (!parsed.ok) return parsed.state;
  let id: string;
  try {
    id = await saveSkill(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("skills");
  if (!parsed.data.id) redirect(`/admin/skills/${id}?created=1`);
  return { status: "success", message: "Skill saved." };
}

export async function deleteSkillAction(formData: FormData) {
  await deleteSkill(idFrom(formData));
  updateTag("skills");
  redirect("/admin/skills");
}

/** Icon picker search (admin only; reads the installed Iconify sets). */
export async function searchIconsAction(query: string): Promise<IconMatch[]> {
  await adminClient();
  return searchIcons(String(query).slice(0, 60));
}
