import "server-only";
import type { z } from "zod";
import type { Json } from "@/lib/supabase/database.types";
import { adminClient, requireAdmin } from "./auth";
import type {
  privateSchema,
  profileSchema,
  seoSchema,
  socialLinkSchema,
} from "./schemas";

function check<T>(res: { data: T; error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

// ── Reads (pages) ────────────────────────────────────────────────────────

export async function getProfileForEdit() {
  const { supabase } = await requireAdmin();
  const [profile, privateRow] = await Promise.all([
    supabase.from("profile").select("*").maybeSingle(),
    supabase.from("profile_private").select("phone, address").maybeSingle(),
  ]);
  const row = check(profile);
  if (!row) throw new Error("The profile row is missing. Run the seed.");
  const seo = (row.seo ?? {}) as Record<string, unknown>;
  const summary = (seo.summary ?? {}) as Record<string, unknown>;
  const keywords = Array.isArray(seo.keywords)
    ? (seo.keywords as string[])
    : typeof seo.keywords === "string"
      ? seo.keywords.split(",").map((k) => k.trim())
      : [];
  return {
    profile: row,
    private: check(privateRow) ?? { phone: null, address: null },
    seo: {
      title: String(summary.title ?? ""),
      description: String(summary.description ?? ""),
      keywords,
      baseUrl: String(seo.baseUrl ?? ""),
      ogSiteName: String(seo.ogSiteName ?? ""),
      twitterSite: String(seo.twitterSite ?? ""),
      author: String(seo.author ?? ""),
    },
  };
}

export async function getSocialLinksForEdit() {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase.from("social_links").select("*").order("sort_order")
    ) ?? []
  );
}

export async function getDashboardCounts() {
  const { supabase, email } = await requireAdmin();
  const count = async (
    table: "projects" | "experiences" | "skills" | "media" | "social_links"
  ) => {
    const { count: n, error } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return n ?? 0;
  };
  const [projects, experiences, skills, media, socialLinks] = await Promise.all(
    [
      count("projects"),
      count("experiences"),
      count("skills"),
      count("media"),
      count("social_links"),
    ]
  );
  return { email, projects, experiences, skills, media, socialLinks };
}

// ── Writes (Server Actions) ──────────────────────────────────────────────

export async function saveProfile(data: z.output<typeof profileSchema>) {
  const supabase = await adminClient();
  check(
    await supabase
      .from("profile")
      .update({ ...data, headline: data.headline || null })
      .eq("id", true)
  );
}

/** Merges into profile.seo so keys without a form field are kept. */
export async function saveSeo(data: z.output<typeof seoSchema>) {
  const supabase = await adminClient();
  const current = check(
    await supabase.from("profile").select("seo").eq("id", true).single()
  );
  const seo = (current?.seo ?? {}) as Record<string, unknown>;
  const summary = (seo.summary ?? {}) as Record<string, unknown>;
  const next = {
    ...seo,
    summary: { ...summary, title: data.title, description: data.description },
    keywords: data.keywords,
    baseUrl: data.baseUrl,
    ogSiteName: data.ogSiteName ?? undefined,
    twitterSite: data.twitterSite ?? undefined,
    author: data.author ?? undefined,
  };
  check(
    await supabase
      .from("profile")
      // JSON round-trip drops the undefined keys.
      .update({ seo: JSON.parse(JSON.stringify(next)) as NonNullable<Json> })
      .eq("id", true)
  );
}

export async function savePrivate(data: z.output<typeof privateSchema>) {
  const supabase = await adminClient();
  check(await supabase.from("profile_private").upsert({ id: true, ...data }));
}

export async function saveSocialLink(data: z.output<typeof socialLinkSchema>) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  const res = id
    ? await supabase.from("social_links").update(row).eq("id", id)
    : await supabase.from("social_links").insert(row);
  if (res.error?.code === "23505") {
    throw new Error(`A link for "${row.network}" already exists.`);
  }
  check(res);
}

export async function deleteSocialLink(id: string) {
  const supabase = await adminClient();
  check(await supabase.from("social_links").delete().eq("id", id));
}
