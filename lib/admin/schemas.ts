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
  avatar_id: z
    .string()
    .trim()
    .refine((v) => v === "" || z.uuid().safeParse(v).success, "Invalid choice.")
    .transform((v) => (v === "" ? null : v)),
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

// ── Phase 3b: projects, experience, skills ──────────────────────────────

const uuid = z.uuid("Invalid id.");

/** A uuid, or empty → null (e.g. "no image" in a select). */
export const optionalId = z
  .string()
  .trim()
  .refine((v) => v === "" || uuid.safeParse(v).success, "Invalid choice.")
  .transform((v) => (v === "" ? null : v));

/** Hidden id field: empty when creating. */
const rowId = z
  .string()
  .trim()
  .refine((v) => v === "" || uuid.safeParse(v).success, "Invalid id.")
  .transform((v) => (v === "" ? undefined : v));

export const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Required.")
  .max(80, "At most 80 characters.")
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "Lowercase letters, digits and single dashes (e.g. my-project)."
  );

/** <input type="date"> value, or empty → null. */
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a date.")
  .transform((v) => (v === "" ? null : v));

const requiredDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Required.");

const endAfterStart = (d: {
  start_date: string | null;
  end_date: string | null;
}) => !d.start_date || !d.end_date || d.end_date >= d.start_date;
const endAfterStartIssue = {
  message: "The end date can't be before the start date.",
  path: ["end_date"],
};

export const projectSchema = z
  .object({
    id: rowId,
    title: requiredText(120),
    slug: slugField,
    url: optionalUrl,
    repo_url: optionalUrl,
    role: optionalText(120),
    summary_md: optionalText(5000),
    start_date: optionalDate,
    end_date: optionalDate,
    image_id: optionalId,
    cover_image_id: optionalId,
    is_featured: checkbox,
    is_visible: checkbox,
  })
  .refine(endAfterStart, endAfterStartIssue);

export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "freelance",
  "internship",
] as const;
export const WORK_MODES = ["remote", "hybrid", "onsite"] as const;

export const experienceSchema = z
  .object({
    id: rowId,
    title: requiredText(120),
    // Either pick an existing organisation or type a new one's name.
    organization_id: optionalId,
    new_organization: optionalText(120),
    employment_type: z.enum(EMPLOYMENT_TYPES),
    work_mode: z
      .union([z.enum(WORK_MODES), z.literal("")])
      .transform((v) => (v === "" ? null : v)),
    location: optionalText(120),
    start_date: requiredDate,
    end_date: optionalDate,
    summary_md: optionalText(5000),
    is_visible: checkbox,
  })
  .refine(endAfterStart, endAfterStartIssue)
  .refine((d) => d.organization_id || d.new_organization, {
    message: "Pick an organisation or enter a new one.",
    path: ["organization_id"],
  });

export const organizationSchema = z.object({
  id: uuid,
  name: requiredText(120),
  url: optionalUrl,
  location: optionalText(120),
  industry: optionalText(120),
});

export const highlightSchema = z.object({
  id: rowId,
  experience_id: uuid,
  text_md: requiredText(1000),
  metric: optionalText(120),
  impact: optionalText(300),
  priority: z.coerce.number().int().min(1).max(5),
});

export const SKILL_KINDS = ["technical", "non_technical"] as const;

export const skillSchema = z.object({
  id: rowId,
  name: requiredText(80),
  slug: slugField,
  kind: z.enum(SKILL_KINDS),
  icon: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^iconify:[a-z0-9-]+:[a-z0-9-]+$/.test(v),
      "Pick an icon, or use iconify:<set>:<name>."
    )
    .transform((v) => (v === "" ? null : v)),
  aliases: z
    .string()
    .max(500)
    .transform((v) => [
      ...new Set(
        v
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean)
      ),
    ]),
  proficiency: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[1-5]$/.test(v), "1 to 5, or empty.")
    .transform((v) => (v === "" ? null : Number(v))),
  description_md: optionalText(2000),
  show_in_tech_stack: checkbox,
});

/** Tables whose rows can be reordered or toggled from a list. */
export const ORDERABLE = ["projects", "experiences", "skills"] as const;
export type Orderable = (typeof ORDERABLE)[number];

export const TOGGLES = {
  projects: ["is_featured", "is_visible"],
  experiences: ["is_visible"],
  skills: ["show_in_tech_stack"],
} as const satisfies Record<Orderable, readonly string[]>;

export const reorderSchema = z.object({
  table: z.enum(ORDERABLE),
  ids: z.array(uuid).min(1).max(500),
});

// ── Phase 4b: posts, topics, series ─────────────────────────────────────

export const POST_STATUSES = [
  "draft",
  "scheduled",
  "published",
  "archived",
] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

/** An ISO timestamp from the browser (the field converts local time), or empty → null. */
const optionalTimestamp = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || !Number.isNaN(Date.parse(v)),
    "Use a date and time."
  )
  .transform((v) => (v === "" ? null : new Date(v).toISOString()));

const optionalOrder = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{1,4}$/.test(v), "A whole number.")
  .transform((v) => (v === "" ? null : Number(v)));

export const postCreateSchema = z.object({
  title: requiredText(200),
  slug: slugField,
});

export const postSchema = z
  .object({
    id: uuid,
    title: requiredText(200),
    subtitle: optionalText(300),
    slug: slugField,
    // Not trimmed at the start: leading indentation can be meaningful.
    body_md: z
      .string()
      .max(200_000, "The post is too long (200,000 characters).")
      .transform((v) => v.replace(/\r\n/g, "\n").trimEnd()),
    excerpt: optionalText(500),
    cover_id: optionalId,
    cover_alt: optionalText(300),
    status: z.enum(POST_STATUSES, "Choose a status."),
    published_at: optionalTimestamp,
    is_featured: checkbox,
    show_toc: checkbox,
    show_on_cv: checkbox,
    series_id: optionalId,
    series_order: optionalOrder,
    seo_title: optionalText(120),
    seo_description: optionalText(300),
    canonical_url: optionalUrl,
    noindex: checkbox,
    new_topics: optionalText(300),
    revision_note: optionalText(200),
  })
  .refine(
    (d) =>
      d.status !== "scheduled" ||
      (d.published_at !== null && Date.parse(d.published_at) > Date.now()),
    {
      message: "A scheduled post needs a publish time in the future.",
      path: ["published_at"],
    }
  )
  .refine((d) => d.series_id === null || d.series_order !== null, {
    message: "Give the post's position in the series.",
    path: ["series_order"],
  });

export const topicSchema = z.object({
  id: rowId,
  name: requiredText(60),
  slug: slugField,
  description: optionalText(500),
});

export const seriesSchema = z.object({
  id: rowId,
  title: requiredText(200),
  slug: slugField,
  description_md: optionalText(5000),
  cover_id: optionalId,
});

// ── Phase 7a: CV data ────────────────────────────────────────────────────

/** Ticked checkboxes (FormData.getAll), as unique uuids. */
export const idListSchema = z
  .array(uuid)
  .max(200)
  .transform((ids) => [...new Set(ids)]);

export const CV_TAG_GROUPS = ["domain", "category"] as const;

export const cvTagSchema = z.object({
  id: rowId,
  name: requiredText(60),
  slug: slugField,
  group: z.enum(CV_TAG_GROUPS),
  description: optionalText(500),
});

/** Comma-separated list → unique trimmed items. */
const commaList = (max: number) =>
  z
    .string()
    .max(max, `At most ${max} characters.`)
    .transform((v) => [
      ...new Set(
        v
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean)
      ),
    ]);

export const educationSchema = z
  .object({
    id: rowId,
    institution: requiredText(200),
    url: optionalUrl,
    study_type: optionalText(120),
    area: optionalText(200),
    start_date: optionalDate,
    end_date: optionalDate,
    score: optionalText(60),
    courses: commaList(2000),
    is_visible: checkbox,
  })
  .refine(endAfterStart, endAfterStartIssue);

export const certificationSchema = z.object({
  id: rowId,
  name: requiredText(200),
  issuer: optionalText(200),
  issued_on: optionalDate,
  url: optionalUrl,
  credential_id: optionalText(200),
  is_visible: checkbox,
});

export const awardSchema = z.object({
  id: rowId,
  title: requiredText(200),
  awarder: optionalText(200),
  awarded_on: optionalDate,
  summary_md: optionalText(2000),
  is_visible: checkbox,
});

export const languageSchema = z.object({
  id: rowId,
  language: requiredText(60),
  fluency: optionalText(60),
});

export const volunteeringSchema = z
  .object({
    id: rowId,
    organization: requiredText(200),
    position: optionalText(200),
    url: optionalUrl,
    start_date: optionalDate,
    end_date: optionalDate,
    summary_md: optionalText(2000),
    is_visible: checkbox,
  })
  .refine(endAfterStart, endAfterStartIssue);

/** The CV-section tables edited at /admin/cv, with their form schemas. */
export const CV_SECTIONS = {
  education: educationSchema,
  certifications: certificationSchema,
  awards: awardSchema,
  languages: languageSchema,
  volunteering: volunteeringSchema,
} as const;
export type CvSection = keyof typeof CV_SECTIONS;
