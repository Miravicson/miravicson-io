"use server";

import { updateTag } from "next/cache";
import {
  type FormState,
  failure,
  formValues,
  parseForm,
} from "@/lib/admin/form";
import {
  deleteSocialLink,
  savePrivate,
  saveProfile,
  saveSeo,
  saveSocialLink,
} from "@/lib/admin/profile";
import {
  privateSchema,
  profileSchema,
  seoSchema,
  socialLinkSchema,
} from "@/lib/admin/schemas";

// Every action re-checks the admin role inside lib/admin (adminClient()),
// validates with zod, writes, then expires the cache tags the public pages
// read (see lib/content), so the site shows the change on the next request.

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(profileSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveProfile(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("profile");
  return { status: "success", message: "Profile saved." };
}

export async function updateSeoAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(seoSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveSeo(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("profile");
  return { status: "success", message: "SEO saved." };
}

export async function updatePrivateAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(privateSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await savePrivate(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  // Private details are never shown on the public site: nothing to refresh.
  return { status: "success", message: "Private details saved." };
}

export async function saveSocialLinkAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = parseForm(socialLinkSchema, formData);
  if (!parsed.ok) return parsed.state;
  try {
    await saveSocialLink(parsed.data);
  } catch (error) {
    return failure(error, formValues(formData));
  }
  updateTag("social-links");
  return {
    status: "success",
    message: parsed.data.id ? "Link saved." : "Link added.",
  };
}

export async function deleteSocialLinkAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid link id.");
  await deleteSocialLink(id);
  updateTag("social-links");
}
