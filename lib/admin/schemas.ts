import { z } from "zod";

/** Trimmed text; an empty field becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters.`)
    .transform((v) => (v === "" ? null : v));

export const requiredText = (max: number) =>
  z.string().trim().min(1, "Required.").max(max, `At most ${max} characters.`);

const isUrl = (v: string) => {
  try {
    const url = new URL(v);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

/** An http(s) URL, or empty → null. */
export const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || isUrl(v), "Enter a full URL (https://…).")
  .transform((v) => (v === "" ? null : v));

export const requiredUrl = z
  .string()
  .trim()
  .refine(isUrl, "Enter a full URL (https://…).");

/** An HTML checkbox: present ("on") when ticked, absent otherwise. */
export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on");

/** Multi-line text; Windows line endings normalised. */
const multiline = (max: number) =>
  z
    .string()
    .max(max, `At most ${max} characters.`)
    .transform((v) => v.replace(/\r\n/g, "\n").trim());

export const profileSchema = z.object({
  name: requiredText(120),
  designation: requiredText(120),
  headline: multiline(200).transform((v) =>
    v
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n")
  ),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "Enter a valid email."
    )
    .transform((v) => (v === "" ? null : v)),
  location: optionalText(120),
  github_username: optionalText(60),
  about_title: optionalText(300),
  about_md: multiline(20000),
  current_project: optionalText(120),
  current_project_url: optionalUrl,
  resume_url: optionalUrl,
});

export const seoSchema = z.object({
  title: requiredText(120),
  description: requiredText(300),
  keywords: multiline(2000).transform((v) =>
    v
      .split(/\n/)
      .map((k) => k.trim())
      .filter(Boolean)
  ),
  baseUrl: requiredUrl,
  ogSiteName: optionalText(120),
  twitterSite: z
    .string()
    .trim()
    .refine((v) => v === "" || /^@\w{1,15}$/.test(v), "Use the form @handle.")
    .transform((v) => (v === "" ? null : v)),
  author: optionalText(200),
});

export const privateSchema = z.object({
  phone: optionalText(40),
  address: optionalText(300),
});

export const socialLinkSchema = z.object({
  id: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  network: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters, digits and dashes."),
  label: requiredText(60),
  url: requiredUrl,
  icon: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^iconify:[a-z0-9-]+:[a-z0-9-]+$/.test(v),
      "Use iconify:<set>:<name>, e.g. iconify:simple-icons:github."
    )
    .transform((v) => (v === "" ? null : v)),
  sort_order: z.coerce.number().int().min(0).max(999),
  show_in_header: checkbox,
  show_in_footer: checkbox,
  show_on_cv: checkbox,
});
