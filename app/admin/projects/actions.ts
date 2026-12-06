"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { deleteProject, saveProject } from "@/lib/admin/content";
import {
  type FormState,
  failure,
  formValues,
  idFrom,
  parseForm,
} from "@/lib/admin/form";
import { projectSchema } from "@/lib/admin/schemas";

export async function saveProjectAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(projectSchema, formData);
  if (!parsed.ok) return parsed.state;
  let id: string;
  try {
    id = await saveProject(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("projects");
  if (!parsed.data.id) redirect(`/admin/projects/${id}?created=1`);
  return { status: "success", message: "Project saved." };
}

export async function deleteProjectAction(formData: FormData) {
  await deleteProject(idFrom(formData));
  updateTag("projects");
  redirect("/admin/projects");
}
