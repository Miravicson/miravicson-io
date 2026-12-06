import "server-only";
import type { z } from "zod";
import { mediaUrl } from "@/lib/storage";
import { adminClient, requireAdmin } from "./auth";
import type {
  experienceSchema,
  highlightSchema,
  Orderable,
  organizationSchema,
  projectSchema,
  skillSchema,
  TOGGLES,
} from "./schemas";

export function check<T>(res: {
  data: T;
  error: { message: string; code?: string } | null;
}) {
  if (res.error) {
    if (res.error.code === "23505") {
      throw new Error("That slug or name is already used by another item.");
    }
    if (res.error.code === "23503") {
      throw new Error("This item is still referenced elsewhere.");
    }
    throw new Error(res.error.message);
  }
  return res.data;
}

/** For .single() results: the row, or an error if there is none. */
export function checkOne<T>(res: {
  data: T;
  error: { message: string; code?: string } | null;
}): NonNullable<T> {
  const data = check(res);
  if (data == null) throw new Error("The item was not found.");
  return data;
}

/**
 * The orderable tables share id / sort_order / toggle columns; the typed
 * client can't express that for a union of table names, so narrow to one.
 */
function orderableTable(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  table: Orderable
) {
  return supabase.from(table as "projects");
}

// ── Media options (pickers) ──────────────────────────────────────────────

export interface MediaOption {
  id: string;
  label: string;
  alt: string;
  url: string;
  isImage: boolean;
}

export async function getMediaOptions(): Promise<MediaOption[]> {
  const { supabase } = await requireAdmin();
  const rows =
    check(
      await supabase
        .from("media")
        .select("id, alt, mime, provider, bucket, path, external_url")
        .order("created_at", { ascending: false })
    ) ?? [];
  return rows.map((m) => {
    const url = mediaUrl(m);
    const file = url.split("/").pop() ?? "";
    return {
      id: m.id,
      label: `${m.alt || "(no alt)"} · ${file}`,
      alt: m.alt,
      url,
      isImage: (m.mime ?? "").startsWith("image/") || !m.mime,
    };
  });
}

// ── Projects ─────────────────────────────────────────────────────────────

export async function listProjects() {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase
        .from("projects")
        .select("id, title, slug, url, is_featured, is_visible, sort_order")
        .order("sort_order")
    ) ?? []
  );
}

export async function getProject(id: string) {
  const { supabase } = await requireAdmin();
  return check(
    await supabase.from("projects").select("*").eq("id", id).maybeSingle()
  );
}

export async function saveProject(data: z.output<typeof projectSchema>) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  if (id) {
    check(await supabase.from("projects").update(row).eq("id", id));
    return id;
  }
  const sort_order = await nextSortOrder("projects");
  return checkOne(
    await supabase
      .from("projects")
      .insert({ ...row, sort_order })
      .select("id")
      .single()
  ).id;
}

export async function deleteProject(id: string) {
  const supabase = await adminClient();
  check(await supabase.from("projects").delete().eq("id", id));
}

// ── Experience ───────────────────────────────────────────────────────────

export async function listExperiences() {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase
        .from("experiences")
        .select(
          "id, title, start_date, end_date, is_visible, sort_order, organization:organization_id(name)"
        )
        .order("sort_order")
    ) ?? []
  );
}

export async function listOrganizations() {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase.from("organizations").select("id, name").order("name")
    ) ?? []
  );
}

export async function getExperience(id: string) {
  const { supabase } = await requireAdmin();
  const role = check(
    await supabase
      .from("experiences")
      .select("*, organization:organization_id(*)")
      .eq("id", id)
      .maybeSingle()
  );
  if (!role) return null;
  const highlights =
    check(
      await supabase
        .from("experience_highlights")
        .select("*")
        .eq("experience_id", id)
        .order("sort_order")
    ) ?? [];
  return { ...role, highlights };
}

export async function saveExperience(data: z.output<typeof experienceSchema>) {
  const supabase = await adminClient();
  const { id, new_organization, organization_id, ...row } = data;
  let orgId = organization_id;
  if (!orgId && new_organization) {
    // Reuse an organisation with the same name rather than duplicating it.
    const existing = check(
      await supabase
        .from("organizations")
        .select("id")
        .ilike("name", new_organization)
        .maybeSingle()
    );
    orgId =
      existing?.id ??
      checkOne(
        await supabase
          .from("organizations")
          .insert({ name: new_organization })
          .select("id")
          .single()
      ).id;
  }
  if (!orgId) throw new Error("Pick an organisation.");
  if (id) {
    check(
      await supabase
        .from("experiences")
        .update({ ...row, organization_id: orgId })
        .eq("id", id)
    );
    return id;
  }
  // New roles go first: the list is most recent first.
  const supabaseRows =
    check(
      await supabase.from("experiences").select("id").order("sort_order")
    ) ?? [];
  const newId = checkOne(
    await supabase
      .from("experiences")
      .insert({ ...row, organization_id: orgId, sort_order: 0 })
      .select("id")
      .single()
  ).id;
  await writeOrder("experiences", [newId, ...supabaseRows.map((r) => r.id)]);
  return newId;
}

/** Deletes the role (highlights cascade) and its organisation if now unused. */
export async function deleteExperience(id: string) {
  const supabase = await adminClient();
  const role = check(
    await supabase
      .from("experiences")
      .select("organization_id")
      .eq("id", id)
      .maybeSingle()
  );
  check(await supabase.from("experiences").delete().eq("id", id));
  if (role) {
    const { count } = await supabase
      .from("experiences")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", role.organization_id);
    if (count === 0) {
      await supabase
        .from("organizations")
        .delete()
        .eq("id", role.organization_id);
    }
  }
}

export async function saveOrganization(
  data: z.output<typeof organizationSchema>
) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  check(await supabase.from("organizations").update(row).eq("id", id));
}

export async function saveHighlight(
  data: z.output<typeof highlightSchema>
): Promise<string> {
  const supabase = await adminClient();
  const { id, ...row } = data;
  if (id) {
    checkOne(
      await supabase
        .from("experience_highlights")
        .update(row)
        .eq("id", id)
        .eq("experience_id", row.experience_id)
        .select("id")
        .maybeSingle()
    );
    return id;
  }
  const last = check(
    await supabase
      .from("experience_highlights")
      .select("sort_order")
      .eq("experience_id", row.experience_id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle()
  );
  return checkOne(
    await supabase
      .from("experience_highlights")
      .insert({ ...row, sort_order: (last?.sort_order ?? -1) + 1 })
      .select("id")
      .single()
  ).id;
}

export async function deleteHighlight(id: string) {
  const supabase = await adminClient();
  check(await supabase.from("experience_highlights").delete().eq("id", id));
}

// ── Skills ───────────────────────────────────────────────────────────────

export async function listSkills() {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase
        .from("skills")
        .select(
          "id, name, slug, icon, kind, show_in_tech_stack, sort_order, skill_tags(tags(name, group))"
        )
        .order("sort_order")
    ) ?? []
  ).map(({ skill_tags, ...skill }) => ({
    ...skill,
    tags: skill_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])),
  }));
}

export async function getSkill(id: string) {
  const { supabase } = await requireAdmin();
  return check(
    await supabase.from("skills").select("*").eq("id", id).maybeSingle()
  );
}

export async function saveSkill(data: z.output<typeof skillSchema>) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  if (id) {
    check(await supabase.from("skills").update(row).eq("id", id));
    return id;
  }
  const sort_order = await nextSortOrder("skills");
  return checkOne(
    await supabase
      .from("skills")
      .insert({ ...row, sort_order })
      .select("id")
      .single()
  ).id;
}

export async function deleteSkill(id: string) {
  const supabase = await adminClient();
  check(await supabase.from("skills").delete().eq("id", id));
}

// ── Ordering and list toggles ────────────────────────────────────────────

async function nextSortOrder(table: Orderable) {
  const supabase = await adminClient();
  const last = check(
    await orderableTable(supabase, table)
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle()
  );
  return (last?.sort_order ?? -1) + 1;
}

/**
 * Sets sort_order = position for the given ids. Only rows whose position
 * changed are written. The ids must be exactly the table's rows, so a stale
 * list can't drop or duplicate positions.
 */
export async function writeOrder(table: Orderable, ids: string[]) {
  const supabase = await adminClient();
  const rows = check(await supabase.from(table).select("id, sort_order")) ?? [];
  const current = new Map(rows.map((r) => [r.id, r.sort_order]));
  if (ids.length !== current.size || ids.some((id) => !current.has(id))) {
    throw new Error("The list changed in another tab. Reload and try again.");
  }
  const changed = ids
    .map((id, index) => ({ id, index }))
    .filter(({ id, index }) => current.get(id) !== index);
  for (const { id, index } of changed) {
    check(
      await supabase.from(table).update({ sort_order: index }).eq("id", id)
    );
  }
}

export async function setToggle<T extends Orderable>(
  table: T,
  id: string,
  field: (typeof TOGGLES)[T][number],
  value: boolean
) {
  const supabase = await adminClient();
  check(
    await orderableTable(supabase, table)
      .update({ [field]: value } as never)
      .eq("id", id)
  );
}
