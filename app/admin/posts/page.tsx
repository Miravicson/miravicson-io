import Link from "next/link";
import { connection } from "next/server";
import { NewButton } from "@/components/admin/new-button";
import { PostStatusBadge, utcTime } from "@/components/admin/post-status";
import { PageHeader } from "@/components/admin/section";
import { countPostsByStatus, listPosts } from "@/lib/admin/posts";
import { POST_STATUSES, type PostStatus } from "@/lib/admin/schemas";
import { cn } from "@/lib/utils";

export default async function PostsPage({
  searchParams,
}: PageProps<"/admin/posts">) {
  const { status: raw, deleted } = await searchParams;
  const status = POST_STATUSES.includes(raw as PostStatus)
    ? (raw as PostStatus)
    : undefined;
  const [posts, counts] = await Promise.all([
    listPosts(status),
    countPostsByStatus(),
  ]);
  await connection();
  const now = Date.now();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const filters = [
    { href: "/admin/posts", label: `All (${total})`, active: !status },
    ...POST_STATUSES.map((s) => ({
      href: `/admin/posts?status=${s}`,
      label: `${s[0].toUpperCase()}${s.slice(1)} (${counts[s]})`,
      active: status === s,
    })),
  ];
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Posts"
          description="Drafts are visible only to you. Scheduled posts go live on their own at the publish time."
        />
        <NewButton href="/admin/posts/new" label="New post" />
      </div>
      {deleted === "1" ? (
        <p
          role="status"
          className="mb-4 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground"
        >
          Post deleted.
        </p>
      ) : null}
      <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-1">
        {filters.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            aria-current={f.active ? "page" : undefined}
            className={cn(
              "rounded-md border px-3 py-1 text-sm hover:bg-accent",
              f.active && "bg-accent font-medium"
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {posts.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {posts.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/posts/${p.id}`}
                  className="font-medium hover:underline"
                >
                  {p.title}
                </Link>
                <p className="truncate text-sm text-muted-foreground">
                  /articles/{p.slug} · {p.word_count ?? 0} words · edited{" "}
                  {utcTime(p.updated_at)}
                </p>
              </div>
              {p.is_featured ? (
                <span className="text-xs text-muted-foreground">Featured</span>
              ) : null}
              <span className="text-sm text-muted-foreground">
                {utcTime(p.published_at)}
              </span>
              <PostStatusBadge
                status={p.status}
                publishedAt={p.published_at}
                now={now}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
          No posts{status ? ` with the status “${status}”` : ""}.
        </p>
      )}
    </>
  );
}
