/**
 * Adds the common-skills catalogue (scripts/data/skill-catalogue.mts): the
 * domain/category tags, the skills, and each new skill's tag links.
 *
 * Additive and re-runnable:
 *   - tags and skills are matched by slug, and existing ones are never changed;
 *   - links are only added for skills this run creates, so tags you removed
 *     from a skill in /admin don't come back;
 *   - new skills are hidden from the home page tech stack.
 *
 * Usage:
 *   pnpm db:seed:skills --dry-run         # local stack, show what's missing
 *   pnpm db:seed:skills                   # local stack
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... pnpm db:seed:skills --production --dry-run
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... pnpm db:seed:skills --production
 *
 * Without SUPABASE_URL it uses .env.development.local (the local stack).
 * Writing anywhere but the local stack needs --production and the project
 * ref (scripts/lib/target.mts). A dry run only reads.
 */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../lib/supabase/database.types.ts";
import {
  CATALOGUE_SKILLS,
  CATALOGUE_TAGS,
  catalogueProblems,
} from "./data/skill-catalogue.mts";
import { describeTarget, ensureWritableTarget } from "./lib/target.mts";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");

const problems = catalogueProblems();
if (problems.length) {
  console.error(`The catalogue has problems:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

if (!process.env.SUPABASE_URL && existsSync(".env.development.local")) {
  process.loadEnvFile(".env.development.local");
}
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  console.error(
    "Usage: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-skill-catalogue.mts [--production] [--dry-run]"
  );
  process.exit(1);
}

if (dryRun) {
  const target = describeTarget(url);
  console.log(
    `Target: ${target.isLocal ? "local Supabase" : `PRODUCTION ${target.label}`} (${url}), dry run: nothing is written`
  );
} else {
  await ensureWritableTarget(url, args);
}

const db = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function must<T>(
  res: { data: T; error: unknown },
  what: string
): NonNullable<T> {
  if (res.error || res.data == null) {
    console.error(`Failed: ${what}`, res.error);
    process.exit(1);
  }
  return res.data;
}

const list = (items: string[]) =>
  items.length ? `\n  ${items.join(", ")}` : " none";

// Tags
const existingTags = must(
  await db.from("tags").select("id, slug, group"),
  "read tags"
);
const tagBySlug = new Map(existingTags.map((t) => [t.slug, t]));
const newTags = CATALOGUE_TAGS.filter((t) => !tagBySlug.has(t.slug));
// A blog topic with a skill tag's slug: skills are never linked to topics.
const clashes = CATALOGUE_TAGS.filter(
  (t) => tagBySlug.get(t.slug)?.group === "topic"
).map((t) => t.slug);
console.log(
  `Tags to add (${newTags.length}):${list(newTags.map((t) => t.slug))}`
);
if (clashes.length) {
  console.warn(
    `These slugs are blog topics, so skills won't be linked to them:${list(clashes)}`
  );
}

// Skills
const existingSkills = must(
  await db.from("skills").select("slug, sort_order"),
  "read skills"
);
const skillSlugs = new Set(existingSkills.map((s) => s.slug));
const newSkills = CATALOGUE_SKILLS.filter((s) => !skillSlugs.has(s.slug));
console.log(
  `Skills to add (${newSkills.length} of ${CATALOGUE_SKILLS.length}):${list(newSkills.map((s) => s.slug))}`
);

if (dryRun) process.exit(0);

if (newTags.length) {
  // Placed after the tags already in each group.
  const nextOrder = { domain: 0, category: 0 };
  for (const t of existingTags) {
    if (t.group === "domain" || t.group === "category") nextOrder[t.group]++;
  }
  const inserted = must(
    await db
      .from("tags")
      .upsert(
        newTags.map((t) => ({
          slug: t.slug,
          name: t.name,
          group: t.group,
          sort_order: nextOrder[t.group]++,
        })),
        { onConflict: "slug", ignoreDuplicates: true }
      )
      .select("id, slug, group"),
    "insert tags"
  );
  for (const t of inserted) tagBySlug.set(t.slug, t);
}
console.log(`tags ✓ (${newTags.length} added)`);

let links = 0;
if (newSkills.length) {
  const firstOrder =
    Math.max(99, ...existingSkills.map((s) => s.sort_order)) + 1;
  const inserted = must(
    await db
      .from("skills")
      .upsert(
        newSkills.map((s, i) => ({
          slug: s.slug,
          name: s.name,
          kind: s.kind ?? "technical",
          aliases: s.aliases ?? [],
          icon: s.icon ?? null,
          show_in_tech_stack: false,
          sort_order: firstOrder + i,
        })),
        { onConflict: "slug", ignoreDuplicates: true }
      )
      .select("id, slug"),
    "insert skills"
  );

  const rows = inserted.flatMap((skill) =>
    (CATALOGUE_SKILLS.find((s) => s.slug === skill.slug)?.tags ?? []).flatMap(
      (slug) => {
        const tag = tagBySlug.get(slug);
        return tag && tag.group !== "topic"
          ? [{ skill_id: skill.id, tag_id: tag.id }]
          : [];
      }
    )
  );
  if (rows.length) {
    must(
      await db
        .from("skill_tags")
        .upsert(rows, { ignoreDuplicates: true })
        .select("skill_id"),
      "link skills to tags"
    );
  }
  links = rows.length;
}
console.log(`skills ✓ (${newSkills.length} added, ${links} tag links)`);
console.log("Done. Review them in /admin/cv.");
