import "server-only";
import { createSupabaseStorageProvider, mediaUrl } from "@/lib/storage";
import {
  isAllowedMime,
  LIBRARY_PREFIX,
  MEDIA_BUCKET,
  MEDIA_MAX_BYTES,
} from "@/lib/storage/limits";
import { adminClient, requireAdmin } from "./auth";

type Client = Awaited<ReturnType<typeof adminClient>>;

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

// ── Where media is used ──────────────────────────────────────────────────

export interface MediaUse {
  mediaId: string;
  /** e.g. "Project “Dot HMO” (cover)" */
  label: string;
  /** Admin page to fix the reference, when there is one. */
  href?: string;
}

// `media\:` too: MDXEditor escapes the colon in image URLs.
const REF =
  /media\\?:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;
const refsIn = (text: string | null) =>
  [...(text ?? "").matchAll(REF)].map((m) => m[1].toLowerCase());

/**
 * Every place content points at a media row: the foreign keys below, plus
 * `media:<id>` references in post bodies and icon fields. Keep the foreign
 * key list in sync with the schema: supabase/tests/database/media.test.sql
 * fails when a new column references public.media.
 */
async function collectUses(supabase: Client): Promise<MediaUse[]> {
  const [profile, orgs, projects, series, posts, skills, links] =
    await Promise.all([
      supabase
        .from("profile")
        .select("avatar_id, avatar_small_id, resume_id")
        .maybeSingle(),
      supabase.from("organizations").select("id, name, logo_id"),
      supabase.from("projects").select("id, title, image_id, cover_image_id"),
      supabase.from("series").select("id, title, cover_id"),
      supabase
        .from("posts")
        .select("id, title, cover_id, og_image_id, body_md"),
      supabase.from("skills").select("id, name, icon").like("icon", "media:%"),
      supabase
        .from("social_links")
        .select("id, label, icon")
        .like("icon", "media:%"),
    ]);
  const uses: MediaUse[] = [];
  const add = (id: string | null, label: string, href?: string) => {
    if (id) uses.push({ mediaId: id.toLowerCase(), label, href });
  };
  const p = check(profile);
  if (p) {
    add(p.avatar_id, "Profile picture", "/admin/profile");
    add(p.avatar_small_id, "Profile picture (small)", "/admin/profile");
    add(p.resume_id, "Résumé file", "/admin/profile");
  }
  for (const o of check(orgs) ?? []) {
    add(o.logo_id, `Organisation “${o.name}” (logo)`);
  }
  for (const pr of check(projects) ?? []) {
    const href = `/admin/projects/${pr.id}`;
    add(pr.image_id, `Project “${pr.title}” (image)`, href);
    add(pr.cover_image_id, `Project “${pr.title}” (cover)`, href);
  }
  for (const s of check(series) ?? []) {
    add(s.cover_id, `Series “${s.title}” (cover)`, "/admin/series");
  }
  for (const post of check(posts) ?? []) {
    const href = `/admin/posts/${post.id}`;
    add(post.cover_id, `Post “${post.title}” (cover)`, href);
    add(post.og_image_id, `Post “${post.title}” (share image)`, href);
    for (const id of new Set(refsIn(post.body_md))) {
      add(id, `Post “${post.title}” (in the text)`, `/admin/posts/${post.id}`);
    }
  }
  for (const s of check(skills) ?? []) {
    for (const id of refsIn(s.icon)) {
      add(id, `Skill “${s.name}” (icon)`, `/admin/skills/${s.id}`);
    }
  }
  for (const l of check(links) ?? []) {
    for (const id of refsIn(l.icon)) {
      add(id, `Social link “${l.label}” (icon)`, "/admin/social-links");
    }
  }
  return uses;
}

// ── Reads ────────────────────────────────────────────────────────────────

const MEDIA_SELECT =
  "id, provider, bucket, path, external_url, alt, caption, mime, size_bytes, width, height, created_at";

function withUrl<T extends Parameters<typeof mediaUrl>[0]>(m: T) {
  let url: string | null = null;
  try {
    url = mediaUrl(m);
  } catch {
    // A row that can't produce a URL is shown as broken, not hidden.
  }
  return { ...m, url };
}

export async function listMediaWithUsage() {
  const { supabase } = await requireAdmin();
  const [rows, uses] = await Promise.all([
    supabase
      .from("media")
      .select(MEDIA_SELECT)
      .order("created_at", { ascending: false }),
    collectUses(supabase),
  ]);
  const count = new Map<string, number>();
  for (const u of uses) count.set(u.mediaId, (count.get(u.mediaId) ?? 0) + 1);
  return (check(rows) ?? []).map((m) => ({
    ...withUrl(m),
    uses: count.get(m.id) ?? 0,
  }));
}

export async function getMediaDetail(id: string) {
  const { supabase } = await requireAdmin();
  const row = check(
    await supabase.from("media").select(MEDIA_SELECT).eq("id", id).maybeSingle()
  );
  if (!row) return null;
  const uses = (await collectUses(supabase)).filter((u) => u.mediaId === id);
  return { ...withUrl(row), uses };
}

// ── Writes ───────────────────────────────────────────────────────────────

/**
 * Records a file the browser has just uploaded. Size and type come from
 * Storage, not from the browser, and must match the bucket's rules.
 */
export async function registerUpload(input: {
  path: string;
  alt: string;
  width: number | null;
  height: number | null;
}) {
  const supabase = await adminClient();
  if (
    !input.path.startsWith(LIBRARY_PREFIX) ||
    input.path.includes("..") ||
    !/^[a-z0-9/._-]+$/.test(input.path)
  ) {
    throw new Error("Invalid upload path.");
  }
  const { data: info, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .info(input.path);
  if (error || !info) throw new Error("The uploaded file was not found.");
  const mime = info.contentType ?? "";
  const size = info.size ?? 0;
  if (!isAllowedMime(mime) || size > MEDIA_MAX_BYTES) {
    throw new Error("That file type or size is not allowed.");
  }
  const isImage = mime.startsWith("image/");
  const dim = (v: number | null) =>
    isImage && v && Number.isInteger(v) && v > 0 && v < 100_000 ? v : null;
  return check(
    await supabase
      .from("media")
      .insert({
        provider: "supabase",
        bucket: MEDIA_BUCKET,
        path: input.path,
        alt: input.alt,
        mime,
        size_bytes: size,
        width: dim(input.width),
        height: dim(input.height),
      })
      .select("id")
      .single()
  )?.id as string;
}

export async function saveMediaMeta(input: {
  id: string;
  alt: string;
  caption: string | null;
}) {
  const supabase = await adminClient();
  check(
    await supabase
      .from("media")
      .update({ alt: input.alt, caption: input.caption })
      .eq("id", input.id)
  );
}

/**
 * Deletes a media row, refusing while anything uses it. For files in
 * Storage the object is removed too; external files (e.g. Cloudinary) are
 * only unregistered.
 */
export async function deleteMedia(id: string) {
  const supabase = await adminClient();
  const row = check(
    await supabase
      .from("media")
      .select("provider, bucket, path")
      .eq("id", id)
      .maybeSingle()
  );
  if (!row) return { cleanupFailed: false };
  const uses = (await collectUses(supabase)).filter((u) => u.mediaId === id);
  if (uses.length) {
    throw new Error(
      `Still used by: ${uses.map((u) => u.label).join(", ")}. Remove those first.`
    );
  }
  // Row first: a leftover file is harmless, a row without its file is not.
  check(await supabase.from("media").delete().eq("id", id));
  if (row.provider === "supabase" && row.bucket && row.path) {
    try {
      await createSupabaseStorageProvider(supabase).remove([
        { bucket: row.bucket, path: row.path },
      ]);
    } catch {
      return { cleanupFailed: true };
    }
  }
  return { cleanupFailed: false };
}
