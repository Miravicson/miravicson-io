import "server-only";
import type { z } from "zod";
import { adminClient, requireAdmin } from "./auth";
import { check, checkOne } from "./content";
import type { CV_SECTIONS, CvSection, cvTagSchema } from "./schemas";

type Client = Awaited<ReturnType<typeof adminClient>>;

// ── Domain and category tags ─────────────────────────────────────────────

export type CvTagGroup = "domain" | "category";

/** Domains and categories with how many skills use each. */
export async function listCvTags() {
  const { supabase } = await requireAdmin();
  const rows =
    check(
      await supabase
        .from("tags")
        .select("id, slug, name, group, description, skill_tags(count)")
        .in("group", ["domain", "category"])
        .order("sort_order")
        .order("name")
    ) ?? [];
  return rows.map(({ skill_tags, ...t }) => ({
    ...t,
    group: t.group as CvTagGroup,
    skills: (skill_tags as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}
export type CvTag = Awaited<ReturnType<typeof listCvTags>>[number];

export async function saveCvTag(data: z.output<typeof cvTagSchema>) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  if (id) {
    // Never turns a blog topic into a domain (or the other way round).
    check(
      await supabase
        .from("tags")
        .update(row)
        .eq("id", id)
        .in("group", ["domain", "category"])
    );
    return id;
  }
  return checkOne(await supabase.from("tags").insert(row).select("id").single())
    .id;
}

export async function deleteCvTag(id: string) {
  const supabase = await adminClient();
  check(
    await supabase
      .from("tags")
      .delete()
      .eq("id", id)
      .in("group", ["domain", "category"])
  );
}

/** The starting set from CMS_PLAN.md; only missing slugs are added. */
const SUGGESTED: { slug: string; name: string; group: CvTagGroup }[] = [
  ...[
    ["frontend", "Frontend"],
    ["backend", "Backend"],
    ["data", "Data"],
    ["devops", "DevOps"],
    ["cloud", "Cloud"],
    ["mobile", "Mobile"],
    ["ai-ml", "AI / ML"],
    ["testing", "Testing"],
    ["security", "Security"],
  ].map(([slug, name]) => ({ slug, name, group: "domain" as const })),
  ...[
    ["language", "Language"],
    ["framework", "Framework"],
    ["database", "Database"],
    ["tool", "Tool"],
    ["practice", "Practice"],
    ["leadership", "Leadership"],
    ["communication", "Communication"],
  ].map(([slug, name]) => ({ slug, name, group: "category" as const })),
];

/** Adds the suggested domains/categories that don't exist yet. */
export async function addSuggestedCvTags(): Promise<number> {
  const supabase = await adminClient();
  const existing = new Set(
    (check(await supabase.from("tags").select("slug")) ?? []).map((t) => t.slug)
  );
  const missing = SUGGESTED.filter((t) => !existing.has(t.slug)).map(
    (t, i) => ({ ...t, sort_order: i })
  );
  if (missing.length) check(await supabase.from("tags").insert(missing));
  return missing.length;
}

// ── Links: skill ↔ tags, role ↔ skills, highlight ↔ skills ───────────────

/**
 * Replaces a link table's rows for one owner. Ids that don't exist make the
 * insert fail on the foreign key, so a tampered form can't link junk.
 */
async function replaceLinks(
  supabase: Client,
  table: "skill_tags" | "experience_skills" | "highlight_skills",
  ownerColumn: "skill_id" | "experience_id" | "highlight_id",
  ownerId: string,
  otherColumn: "tag_id" | "skill_id",
  ids: string[]
) {
  const from = () => supabase.from(table as "skill_tags");
  check(
    await from()
      .delete()
      .eq(ownerColumn as "skill_id", ownerId)
  );
  if (ids.length) {
    check(
      await from().insert(
        ids.map((id) => ({ [ownerColumn]: ownerId, [otherColumn]: id })) as {
          skill_id: string;
          tag_id: string;
        }[]
      )
    );
  }
}

export async function setSkillTags(skillId: string, tagIds: string[]) {
  const supabase = await adminClient();
  // Only domain/category tags: blog topics link to posts, not skills.
  if (tagIds.length) {
    const ok = check(
      await supabase
        .from("tags")
        .select("id")
        .in("id", tagIds)
        .in("group", ["domain", "category"])
    );
    if ((ok?.length ?? 0) !== tagIds.length) throw new Error("Invalid tags.");
  }
  await replaceLinks(
    supabase,
    "skill_tags",
    "skill_id",
    skillId,
    "tag_id",
    tagIds
  );
}

export async function getSkillTagIds(skillId: string) {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase.from("skill_tags").select("tag_id").eq("skill_id", skillId)
    ) ?? []
  ).map((r) => r.tag_id);
}

export async function setExperienceSkills(
  experienceId: string,
  skillIds: string[]
) {
  const supabase = await adminClient();
  await replaceLinks(
    supabase,
    "experience_skills",
    "experience_id",
    experienceId,
    "skill_id",
    skillIds
  );
  // A highlight can only show skills used in its role: drop the others.
  const highlights = (
    check(
      await supabase
        .from("experience_highlights")
        .select("id")
        .eq("experience_id", experienceId)
    ) ?? []
  ).map((h) => h.id);
  if (highlights.length) {
    let stale = supabase
      .from("highlight_skills")
      .delete()
      .in("highlight_id", highlights);
    if (skillIds.length) {
      stale = stale.not("skill_id", "in", `(${skillIds.join(",")})`);
    }
    check(await stale);
  }
}

export async function setHighlightSkills(
  highlightId: string,
  experienceId: string,
  skillIds: string[]
) {
  const supabase = await adminClient();
  const h = check(
    await supabase
      .from("experience_highlights")
      .select("id")
      .eq("id", highlightId)
      .eq("experience_id", experienceId)
      .maybeSingle()
  );
  if (!h) throw new Error("The highlight was not found.");
  if (skillIds.length) {
    const used = new Set(
      (
        check(
          await supabase
            .from("experience_skills")
            .select("skill_id")
            .eq("experience_id", experienceId)
        ) ?? []
      ).map((r) => r.skill_id)
    );
    if (skillIds.some((id) => !used.has(id))) {
      throw new Error("Add the skill to the role first.");
    }
  }
  await replaceLinks(
    supabase,
    "highlight_skills",
    "highlight_id",
    highlightId,
    "skill_id",
    skillIds
  );
}

/** Skill ids of a role and of each of its highlights. */
export async function getRoleSkillLinks(experienceId: string) {
  const { supabase } = await requireAdmin();
  const [role, highlights] = await Promise.all([
    supabase
      .from("experience_skills")
      .select("skill_id")
      .eq("experience_id", experienceId),
    supabase
      .from("highlight_skills")
      .select(
        "highlight_id, skill_id, experience_highlights!inner(experience_id)"
      )
      .eq("experience_highlights.experience_id", experienceId),
  ]);
  const byHighlight: Record<string, string[]> = {};
  for (const r of check(highlights) ?? []) {
    byHighlight[r.highlight_id] = [
      ...(byHighlight[r.highlight_id] ?? []),
      r.skill_id,
    ];
  }
  return {
    role: (check(role) ?? []).map((r) => r.skill_id),
    byHighlight,
  };
}

// ── CV sections (education, certifications, awards, languages, …) ────────

type Tables =
  import("@/lib/supabase/database.types").Database["public"]["Tables"];
export type CvRow<T extends CvSection> = Tables[T]["Row"];

/** Every CV-section row, newest first (languages in their own order). */
export async function listCvSections() {
  const { supabase } = await requireAdmin();
  const newest = { ascending: false, nullsFirst: false } as const;
  const [education, certifications, awards, languages, volunteering] =
    await Promise.all([
      supabase
        .from("education")
        .select("*")
        .order("start_date", newest)
        .order("created_at"),
      supabase
        .from("certifications")
        .select("*")
        .order("issued_on", newest)
        .order("created_at"),
      supabase
        .from("awards")
        .select("*")
        .order("awarded_on", newest)
        .order("created_at"),
      supabase
        .from("languages")
        .select("*")
        .order("sort_order")
        .order("created_at"),
      supabase
        .from("volunteering")
        .select("*")
        .order("start_date", newest)
        .order("created_at"),
    ]);
  return {
    education: check(education) ?? [],
    certifications: check(certifications) ?? [],
    awards: check(awards) ?? [],
    languages: check(languages) ?? [],
    volunteering: check(volunteering) ?? [],
  };
}

export async function saveCvItem<T extends CvSection>(
  table: T,
  data: z.output<(typeof CV_SECTIONS)[T]>
) {
  const supabase = await adminClient();
  const { id, ...row } = data as { id?: string } & Record<string, unknown>;
  const from = () => supabase.from(table as "education");
  if (id) {
    check(
      await from()
        .update(row as never)
        .eq("id", id)
    );
    return id;
  }
  return checkOne(
    await from()
      .insert(row as never)
      .select("id")
      .single()
  ).id;
}

export async function deleteCvItem(table: CvSection, id: string) {
  const supabase = await adminClient();
  check(
    await supabase
      .from(table as "education")
      .delete()
      .eq("id", id)
  );
}

/** Sentences of a paragraph (keeps "e.g." and decimals like 2.5 intact). */
export function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

/**
 * Draft highlights from the role's summary, one per sentence, for curating.
 * Only for a role without highlights, so it can't create duplicates.
 */
export async function highlightsFromSummary(
  experienceId: string
): Promise<number> {
  const supabase = await adminClient();
  const role = checkOne(
    await supabase
      .from("experiences")
      .select("summary_md, experience_highlights(count)")
      .eq("id", experienceId)
      .maybeSingle()
  );
  const existing =
    (role.experience_highlights as unknown as { count: number }[])[0]?.count ??
    0;
  if (existing) throw new Error("This role already has highlights.");
  const drafts = sentences(role.summary_md ?? "");
  if (!drafts.length) throw new Error("The role has no summary to split.");
  check(
    await supabase.from("experience_highlights").insert(
      drafts.map((text_md, sort_order) => ({
        experience_id: experienceId,
        text_md,
        sort_order,
      }))
    )
  );
  return drafts.length;
}
