import "server-only";
import type { z } from "zod";
import { analyzeMarkdown } from "@/lib/blog/analyze";
import { adminClient, requireAdmin } from "./auth";
import { check, checkOne } from "./content";
import type {
  PostStatus,
  postCreateSchema,
  postSchema,
  seriesSchema,
  topicSchema,
} from "./schemas";

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

// ── Posts: reads ─────────────────────────────────────────────────────────

export async function listPosts(status?: PostStatus) {
  const { supabase } = await requireAdmin();
  let query = supabase
    .from("posts")
    .select(
      "id, slug, title, status, published_at, updated_at, is_featured, word_count"
    )
    .order("updated_at", { ascending: false });
  if (status) query = query.eq("status", status);
  return check(await query) ?? [];
}

export async function countPostsByStatus() {
  const { supabase } = await requireAdmin();
  const rows = check(await supabase.from("posts").select("status")) ?? [];
  const counts: Record<PostStatus, number> = {
    draft: 0,
    scheduled: 0,
    published: 0,
    archived: 0,
  };
  for (const r of rows) counts[r.status] += 1;
  return counts;
}

export async function getPostForEdit(id: string) {
  const { supabase } = await requireAdmin();
  const post = check(
    await supabase
      .from("posts")
      .select("*, post_tags(tag_id, sort_order)")
      .eq("id", id)
      .maybeSingle()
  );
  if (!post) return null;
  const { post_tags, ...rest } = post;
  return {
    ...rest,
    tag_ids: post_tags
      .toSorted((a, b) => a.sort_order - b.sort_order)
      .map((t) => t.tag_id),
  };
}

export type PostForEdit = NonNullable<
  Awaited<ReturnType<typeof getPostForEdit>>
>;

// ── Posts: writes ────────────────────────────────────────────────────────

export async function createPost(data: z.output<typeof postCreateSchema>) {
  const supabase = await adminClient();
  return checkOne(
    await supabase
      .from("posts")
      .insert({ title: data.title, slug: data.slug, status: "draft" })
      .select("id")
      .single()
  ).id;
}

/** Topic ids for comma-separated new topic names (created as needed). */
async function topicIds(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  names: string | null
) {
  const wanted = (names ?? "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => ({ name: name.slice(0, 60), slug: slugify(name) }))
    .filter((t) => t.slug);
  if (!wanted.length) return [];
  check(
    await supabase.from("tags").upsert(
      wanted.map((t) => ({ ...t, group: "topic" as const })),
      { onConflict: "slug", ignoreDuplicates: true }
    )
  );
  const rows =
    check(
      await supabase
        .from("tags")
        .select("id, slug")
        .in(
          "slug",
          wanted.map((t) => t.slug)
        )
    ) ?? [];
  return wanted.flatMap((t) => rows.find((r) => r.slug === t.slug)?.id ?? []);
}

/**
 * Saves a post: derived facts (word count, reading time, code/mermaid,
 * default excerpt), publish date rules, topics, and a revision when the
 * title or text changed. Returns the old and new slug (for cache refresh).
 */
export async function savePost(
  data: z.output<typeof postSchema>,
  tagIds: string[]
) {
  const supabase = await adminClient();
  const before = checkOne(
    await supabase
      .from("posts")
      .select("slug, title, body_md, published_at")
      .eq("id", data.id)
      .single()
  );

  // MDXEditor escapes the colon in image URLs (`media\:<id>`); store the
  // plain reference so every reader of body_md sees the same form.
  const body = data.body_md.replace(/media\\:/g, "media:");
  const facts = analyzeMarkdown(body);

  let publishedAt = data.published_at ?? before.published_at;
  if (data.status !== "draft" && !publishedAt) {
    publishedAt = new Date().toISOString();
  }

  const { id, new_topics, revision_note, ...fields } = data;
  check(
    await supabase
      .from("posts")
      .update({
        ...fields,
        body_md: body,
        published_at: publishedAt,
        excerpt: fields.excerpt ?? (facts.excerpt || null),
        series_order: fields.series_id ? fields.series_order : null,
        word_count: facts.wordCount,
        reading_time_min: facts.readingTimeMin,
        has_code: facts.hasCode,
        has_mermaid: facts.hasMermaid,
      })
      .eq("id", id)
  );

  const allTags = [
    ...new Set([...tagIds, ...(await topicIds(supabase, new_topics))]),
  ];
  check(await supabase.from("post_tags").delete().eq("post_id", id));
  if (allTags.length) {
    check(
      await supabase.from("post_tags").insert(
        allTags.map((tag_id, sort_order) => ({
          post_id: id,
          tag_id,
          sort_order,
        }))
      )
    );
  }

  if (body !== before.body_md || data.title !== before.title) {
    // The first save of a post with no history (e.g. a migrated post) also
    // keeps the version it replaces, so the original can always be restored.
    const { count } = await supabase
      .from("post_revisions")
      .select("id", { count: "exact", head: true })
      .eq("post_id", id);
    const rows = [
      ...(count === 0 && before.body_md
        ? [
            {
              post_id: id,
              title: before.title,
              body_md: before.body_md,
              note: "The version before the first save in the editor",
            },
          ]
        : []),
      { post_id: id, title: data.title, body_md: body, note: revision_note },
    ];
    // Inserted in order, so the new version is the latest.
    for (const row of rows) {
      check(await supabase.from("post_revisions").insert(row));
    }
  }
  return { oldSlug: before.slug, slug: data.slug };
}

export async function deletePost(id: string) {
  const supabase = await adminClient();
  return checkOne(
    await supabase.from("posts").delete().eq("id", id).select("slug").single()
  ).slug;
}

// ── Revisions ────────────────────────────────────────────────────────────

export async function listRevisions(postId: string) {
  const { supabase } = await requireAdmin();
  return (
    check(
      await supabase
        .from("post_revisions")
        .select("id, title, note, created_at, body_md")
        .eq("post_id", postId)
        .order("created_at", { ascending: false })
        .limit(50)
    ) ?? []
  );
}

/** Puts a revision's title and text back (recorded as a new revision). */
export async function restoreRevision(postId: string, revisionId: string) {
  const supabase = await adminClient();
  const rev = checkOne(
    await supabase
      .from("post_revisions")
      .select("title, body_md, created_at")
      .eq("id", revisionId)
      .eq("post_id", postId)
      .single()
  );
  const facts = analyzeMarkdown(rev.body_md);
  const post = checkOne(
    await supabase
      .from("posts")
      .update({
        title: rev.title,
        body_md: rev.body_md,
        word_count: facts.wordCount,
        reading_time_min: facts.readingTimeMin,
        has_code: facts.hasCode,
        has_mermaid: facts.hasMermaid,
      })
      .eq("id", postId)
      .select("slug")
      .single()
  );
  check(
    await supabase.from("post_revisions").insert({
      post_id: postId,
      title: rev.title,
      body_md: rev.body_md,
      note: `Restored the version from ${new Date(rev.created_at).toISOString().slice(0, 16).replace("T", " ")} UTC`,
    })
  );
  return post.slug;
}

// ── Topics (tags in the "topic" group) ───────────────────────────────────

export async function listTopics() {
  const { supabase } = await requireAdmin();
  const rows =
    check(
      await supabase
        .from("tags")
        .select("id, slug, name, description, post_tags(count)")
        .eq("group", "topic")
        .order("name")
    ) ?? [];
  return rows.map(({ post_tags, ...t }) => ({
    ...t,
    posts: (post_tags as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}

export async function saveTopic(data: z.output<typeof topicSchema>) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  if (id) {
    check(
      await supabase.from("tags").update(row).eq("id", id).eq("group", "topic")
    );
    return id;
  }
  return checkOne(
    await supabase
      .from("tags")
      .insert({ ...row, group: "topic" })
      .select("id")
      .single()
  ).id;
}

export async function deleteTopic(id: string) {
  const supabase = await adminClient();
  check(await supabase.from("tags").delete().eq("id", id).eq("group", "topic"));
}

// ── Series ───────────────────────────────────────────────────────────────

export async function listSeries() {
  const { supabase } = await requireAdmin();
  const rows =
    check(
      await supabase
        .from("series")
        .select("id, slug, title, description_md, cover_id, posts(count)")
        .order("title")
    ) ?? [];
  return rows.map(({ posts, ...s }) => ({
    ...s,
    posts: (posts as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}

export async function saveSeries(data: z.output<typeof seriesSchema>) {
  const supabase = await adminClient();
  const { id, ...row } = data;
  if (id) {
    check(await supabase.from("series").update(row).eq("id", id));
    return id;
  }
  return checkOne(
    await supabase.from("series").insert(row).select("id").single()
  ).id;
}

export async function deleteSeries(id: string) {
  const supabase = await adminClient();
  check(await supabase.from("series").delete().eq("id", id));
}

/** Topics and series for the post form's pickers. */
export async function getPostPickers() {
  const { supabase } = await requireAdmin();
  const [topics, series] = await Promise.all([
    supabase.from("tags").select("id, name").eq("group", "topic").order("name"),
    supabase.from("series").select("id, title").order("title"),
  ]);
  return { topics: check(topics) ?? [], series: check(series) ?? [] };
}
