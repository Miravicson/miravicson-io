/**
 * One-off (re-runnable) seed: copies lib/data/data.ts and the hard-coded tech
 * stack into Supabase. Rows are matched on natural keys (slug, network,
 * organisation name, media URL, role).
 *
 * By default it only INSERTS rows that are missing and never changes existing
 * ones, so content edited in the dashboard or admin is safe. Pass --overwrite
 * to reset existing rows to the data.ts values.
 *
 * Images keep their current URLs as `external` media rows; Phase 5 moves them
 * to Storage.
 *
 * Usage:
 *   set -a; source .env.development.local; set +a
 *   node scripts/seed-from-data.mts                    # local stack
 *   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-from-data.mts --production
 *   ... --overwrite    replace existing rows with the data.ts values
 */
import { createClient } from "@supabase/supabase-js";
import userData from "../lib/data/data.ts";
import type { Database } from "../lib/supabase/database.types.ts";
import { ensureWritableTarget } from "./lib/target.mts";

const args = process.argv.slice(2);
const overwrite = args.includes("--overwrite");
/** upsert options: update on conflict only with --overwrite. */
const onConflict = (column: string) => ({
  onConflict: column,
  ignoreDuplicates: !overwrite,
});
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) {
  console.error(
    "Usage: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-from-data.mts [--production]"
  );
  process.exit(1);
}
await ensureWritableTarget(url, args);
console.log(
  overwrite
    ? "Mode: --overwrite (existing rows are reset to data.ts)"
    : "Mode: insert missing rows only (existing rows are left alone)"
);

const db = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function must<T>(res: { data: T; error: unknown }, what: string): T {
  if (res.error) {
    console.error(`Failed: ${what}`, res.error);
    process.exit(1);
  }
  return res.data;
}

/** Like must(), for queries that must return a row. */
function one<T>(
  res: { data: T; error: unknown },
  what: string
): NonNullable<T> {
  const data = must(res, what);
  if (data === null || data === undefined) {
    console.error(`Failed: ${what} returned no row`);
    process.exit(1);
  }
  return data;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Normalises a link for matching (data.ts has one quoted URL). */
const cleanUrl = (s: string) => s.replace(/^"+|"+$/g, "").trim();
const sameLink = (a: string, b: string) =>
  cleanUrl(a).replace(/\/+$/, "") === cleanUrl(b).replace(/\/+$/, "");

/** Find-or-create an external media row by URL. */
async function externalMedia(externalUrl: string, alt = ""): Promise<string> {
  const found = must(
    await db
      .from("media")
      .select("id")
      .eq("provider", "external")
      .eq("external_url", externalUrl)
      .maybeSingle(),
    `find media ${externalUrl}`
  );
  if (found) return found.id;
  const row = one(
    await db
      .from("media")
      .insert({ provider: "external", external_url: externalUrl, alt })
      .select("id")
      .single(),
    `insert media ${externalUrl}`
  );
  return row.id;
}

// ── Profile ──────────────────────────────────────────────────────────────
const avatarId = await externalMedia(userData.avatarUrl, userData.name);
const avatarSmallId = await externalMedia(
  userData.avatarUrlSmall,
  userData.name
);
const { phone, address, about, SEO } = userData;

must(
  await db.from("profile").upsert(
    {
      id: true,
      name: userData.name,
      designation: userData.designation,
      email: userData.email,
      location: address,
      github_username: userData.githubUsername,
      avatar_id: avatarId,
      avatar_small_id: avatarSmallId,
      about_title: about.title,
      // Paragraphs separated by a blank line (Markdown).
      about_md: about.description.join("\n\n"),
      current_project: about.currentProject,
      current_project_url: about.currentProjectUrl,
      resume_url: userData.resumeUrl,
      // The hero heading, one line per row (was hard-coded in hero.tsx).
      headline: "Senior\nSoftware\nEngineer.",
      // Keywords as the live site served them from app/layout.tsx; data.ts had
      // an older, unused string.
      seo: {
        ...SEO,
        keywords: [
          "Victor Chiagozie Ughonu",
          "Miravicson",
          "Intel Student Ambassador, Nigeria",
          "Full-stack Software Engineer",
          "CTO Bloomers.ng",
        ],
      },
    },
    onConflict("id")
  ),
  "upsert profile"
);
must(
  await db
    .from("profile_private")
    .upsert({ id: true, phone, address }, onConflict("id")),
  "upsert profile_private"
);
console.log("profile ✓");

// ── Social links ─────────────────────────────────────────────────────────
// Header and footer show Instagram, Twitter and LinkedIn; GitHub only on the
// About page (same as before).
const socials = Object.entries(userData.socialLinks).map(
  ([network, { link, name }], i) => ({
    network,
    label: name,
    url: link,
    icon: `iconify:simple-icons:${network}`,
    show_in_header: network !== "github",
    show_in_footer: network !== "github",
    show_on_cv: true,
    sort_order: i,
  })
);
must(
  await db.from("social_links").upsert(socials, onConflict("network")),
  "upsert social_links"
);
console.log(`social_links ✓ (${socials.length})`);

// ── Projects (+ featured covers from selectedProjects) ───────────────────
for (const [i, p] of userData.projects.entries()) {
  const featured = userData.selectedProjects.find((s) =>
    sameLink(s.link, p.link)
  );
  const imageId = await externalMedia(p.imgUrl, p.title);
  const coverId = featured
    ? await externalMedia(featured.coverImage, p.title)
    : null;
  must(
    await db.from("projects").upsert(
      {
        slug: slugify(p.title),
        title: p.title,
        url: cleanUrl(p.link),
        image_id: imageId,
        cover_image_id: coverId,
        is_featured: Boolean(featured),
        is_visible: true,
        sort_order: i,
      },
      onConflict("slug")
    ),
    `upsert project ${p.title}`
  );
}
const unmatched = userData.selectedProjects.filter(
  (s) => !userData.projects.some((p) => sameLink(s.link, p.link))
);
if (unmatched.length) {
  console.error(
    "Selected projects with no matching project:",
    unmatched.map((s) => s.title)
  );
  process.exit(1);
}
console.log(`projects ✓ (${userData.projects.length})`);

// ── Organisations + experiences ──────────────────────────────────────────
// data.ts only has a start year per role, so start_date is 1 January of that
// year and end_date is left empty. Fix the real dates in the admin (Phase 3).
for (const [i, e] of userData.experience.entries()) {
  const contract = /\(contract\)/i.test(e.company);
  const orgName = e.company.replace(/\s*\(contract\)\s*/i, "").trim();

  let org = must(
    await db
      .from("organizations")
      .select("id")
      .eq("name", orgName)
      .maybeSingle(),
    `find org ${orgName}`
  );
  if (org && overwrite) {
    must(
      await db
        .from("organizations")
        .update({ url: e.companyLink })
        .eq("id", org.id),
      `update org ${orgName}`
    );
  } else if (!org) {
    org = one(
      await db
        .from("organizations")
        .insert({ name: orgName, url: e.companyLink })
        .select("id")
        .single(),
      `insert org ${orgName}`
    );
  }

  const row = {
    organization_id: org.id,
    title: e.title,
    employment_type: contract ? ("contract" as const) : ("full_time" as const),
    start_date: `${e.year}-01-01`,
    summary_md: e.desc,
    is_visible: true,
    sort_order: i,
  };
  const existing = must(
    await db
      .from("experiences")
      .select("id")
      .eq("organization_id", org.id)
      .eq("title", e.title)
      .maybeSingle(),
    `find experience ${e.title}`
  );
  if (!existing) {
    must(
      await db.from("experiences").insert(row),
      `insert experience ${e.title} @ ${orgName}`
    );
  } else if (overwrite) {
    must(
      await db.from("experiences").update(row).eq("id", existing.id),
      `update experience ${e.title} @ ${orgName}`
    );
  }
}
console.log(`experiences ✓ (${userData.experience.length})`);

// ── Tech stack (was hard-coded in components/tech-stack-thumbnail.tsx) ───
// Icon refs follow Iconify naming (`iconify:<set>:<name>`); lib/icons maps
// them to the components the site renders.
const techStack: [name: string, icon: string][] = [
  ["React", "iconify:bxl:react"],
  ["Nodejs", "iconify:bxl:nodejs"],
  ["Javascript", "iconify:bxl:javascript"],
  ["TypeScript", "iconify:simple-icons:typescript"],
  ["NestJs", "iconify:simple-icons:nestjs"],
  ["MongoDB", "iconify:simple-icons:mongodb"],
  ["PostgreSQL", "iconify:simple-icons:postgresql"],
  ["Redux", "iconify:simple-icons:redux"],
  ["NextJs", "iconify:simple-icons:vercel"],
  ["Python", "iconify:bxl:python"],
  ["Django", "iconify:simple-icons:django"],
  ["Flask", "iconify:simple-icons:flask"],
  ["TailwindCss", "iconify:bxl:tailwind-css"],
  ["HTML5", "iconify:bxl:html5"],
  ["MySQL", "iconify:simple-icons:mysql"],
  ["Jest", "iconify:simple-icons:jest"],
  ["SASS", "iconify:simple-icons:sass"],
  ["CSS3", "iconify:bxl:css3"],
  ["Styled Components", "iconify:simple-icons:styledcomponents"],
  ["Socket.IO", "iconify:simple-icons:socketdotio"],
  ["Docker", "iconify:simple-icons:docker"],
  ["Express", "iconify:simple-icons:express"],
  ["Confluence", "iconify:simple-icons:confluence"],
  ["Jira", "iconify:simple-icons:jira"],
  ["Redis", "iconify:simple-icons:redis"],
  ["AntDesign", "iconify:simple-icons:antdesign"],
  ["Gatsby", "iconify:simple-icons:gatsby"],
  ["Github", "iconify:bxl:github"],
  ["Git", "iconify:bxl:git"],
  ["Google Cloud", "iconify:bxl:google-cloud"],
  ["AWS", "iconify:bxl:aws"],
  ["Mocha", "iconify:simple-icons:mocha"],
  ["Java", "iconify:bxl:java"],
  ["SpringBoot", "iconify:simple-icons:springboot"],
];
// Same order the component used: plain string comparison of the names.
const sorted = [...techStack].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
must(
  await db.from("skills").upsert(
    sorted.map(([name, icon], i) => ({
      slug: slugify(name),
      name,
      kind: "technical" as const,
      icon,
      show_in_tech_stack: true,
      sort_order: i,
    })),
    onConflict("slug")
  ),
  "upsert skills"
);
console.log(`skills ✓ (${sorted.length})`);

// Default domain/category tags and the skills' links (the mapping lives in
// the migration 20261208120000_default_skill_tags.sql). Additive: tags edited
// in /admin are kept.
const linked = must(
  await db.rpc("apply_default_skill_tags"),
  "apply default skill tags"
);
console.log(`skill tags ✓ (${linked} new links)`);
console.log("Seed complete.");
