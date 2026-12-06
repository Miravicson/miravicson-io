import { ExternalLink, Eye } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CreatedNotice } from "@/components/admin/created-notice";
import { BackLink } from "@/components/admin/new-button";
import { PostStatusBadge, utcTime } from "@/components/admin/post-status";
import { PageHeader, Section } from "@/components/admin/section";
import { Button } from "@/components/ui/button";
import { getMediaOptions } from "@/lib/admin/content";
import {
  getPostForEdit,
  getPostPickers,
  listRevisions,
} from "@/lib/admin/posts";
import { restoreRevisionAction } from "../actions";
import { PostForm } from "./post-form";

export default async function EditPostPage({
  params,
  searchParams,
}: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [post, media, pickers, revisions] = await Promise.all([
    getPostForEdit(id),
    getMediaOptions(),
    getPostPickers(),
    listRevisions(id),
  ]);
  if (!post) notFound();
  const { restored } = await searchParams;
  await connection();
  const now = Date.now();
  const live =
    post.status !== "draft" &&
    post.published_at !== null &&
    Date.parse(post.published_at) <= now;

  return (
    <>
      <BackLink href="/admin/posts" label="Posts" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title={post.title}
          description={
            <span className="flex flex-wrap items-center gap-2">
              <PostStatusBadge
                status={post.status}
                publishedAt={post.published_at}
                now={now}
              />
              <span>/articles/{post.slug}</span>
            </span>
          }
        />
        <div className="flex gap-2">
          {/* Shows the saved version, drafts included, on the real page. */}
          <Button asChild variant="outline" size="sm">
            <a
              href={`/api/draft?id=${post.id}`}
              target="_blank"
              rel="noreferrer"
            >
              <Eye className="size-4" aria-hidden />
              Preview
            </a>
          </Button>
          {live ? (
            <Button asChild variant="outline" size="sm">
              <a
                href={`/articles/${post.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="size-4" aria-hidden />
                View
              </a>
            </Button>
          ) : null}
        </div>
      </div>
      <CreatedNotice searchParams={searchParams} what="Draft" />
      {restored === "1" ? (
        <p
          role="status"
          className="mb-6 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground"
        >
          Revision restored.
        </p>
      ) : null}

      <PostForm
        post={post}
        media={media}
        topics={pickers.topics}
        series={pickers.series}
      />

      <div className="mt-8">
        <Section
          title="History"
          description="A version is kept each time the title or text changes. Restoring puts that title and text back (other fields stay)."
        >
          {revisions.length ? (
            <ol className="divide-y">
              {revisions.map((r, i) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-start gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      {utcTime(r.created_at)}
                      {i === 0 ? (
                        <span className="text-muted-foreground">
                          {" "}
                          · current
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {r.note ?? r.title}
                    </p>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-muted-foreground">
                        Show text
                      </summary>
                      <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded border bg-muted p-3 text-xs">
                        {r.body_md}
                      </pre>
                    </details>
                  </div>
                  {i > 0 ? (
                    <form action={restoreRevisionAction}>
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="revision_id" value={r.id} />
                      <Button type="submit" variant="outline" size="sm">
                        Restore
                      </Button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              No saved versions yet.
            </p>
          )}
        </Section>
      </div>
    </>
  );
}
