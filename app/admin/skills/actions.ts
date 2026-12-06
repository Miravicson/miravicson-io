"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { type IconMatch, searchIcons } from "@/components/icons/ref-icon";
import { adminClient } from "@/lib/admin/auth";
import { deleteSkill, saveSkill } from "@/lib/admin/content";
import { setSkillTags } from "@/lib/admin/cv";
import {
  type FormState,
  failure,
  formValuesWithLists,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { idListSchema, skillSchema } from "@/lib/admin/schemas";

export async function saveSkillAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const values = formValuesWithLists(formData, ["tag_ids"]);
  const parsed = parseForm(skillSchema, formData);
  if (!parsed.ok) return { ...parsed.state, values };
  const tagIds = idListSchema.safeParse(formData.getAll("tag_ids"));
  if (!tagIds.success) {
    return { status: "error", message: "Invalid tags.", values };
  }
  let id: string;
  try {
    id = await saveSkill(parsed.data);
    await setSkillTags(id, tagIds.data);
  } catch (error) {
    return failure(error, values);
  }
  updateTag("skills");
  updateTag("cv");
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
