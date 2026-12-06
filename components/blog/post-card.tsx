import Image from "next/image";
import Link from "next/link";
import type { PostSummary } from "@/lib/content";
import { cn } from "@/lib/utils";
import { postDate, readingTime } from "./format";

/** A post in a list: cover, title, excerpt, date, reading time, topics. */
export function PostCard({
  post,
  showCover = true,
  className,
}: {
  post: PostSummary;
  showCover?: boolean;
  className?: string;
}) {
  const meta = [postDate(post.publishedAt), readingTime(post.readingTimeMin)]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link
      href={`/articles/${post.slug}`}
      className={cn("group flex flex-col", className)}
    >
      {showCover && post.coverUrl ? (
        <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-md bg-very-subdued">
          <Image
            src={post.coverUrl}
            alt=""
            fill
            sizes="(min-width: 992px) 30vw, (min-width: 550px) 45vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      ) : null}
      <p className="mb-2 text-[0.8125rem] text-secondary-text">{meta}</p>
      <h2 className="mb-[0.5em] text-[1.125rem] font-medium leading-[1.4em]">
        {post.title}
      </h2>
      <p className="m-0 line-clamp-3 text-[0.9375rem] leading-[1.6em] text-paragraph-text opacity-75">
        {post.excerpt}
      </p>
      {post.tags.length ? (
        <p className="mt-3 text-[0.8125rem] text-secondary-text">
          {post.tags.map((t) => t.name).join(" · ")}
        </p>
      ) : null}
      <span className="mt-4 inline-flex items-center gap-1 text-[1rem] font-medium">
        Read more
        <span
          aria-hidden
          className="transition-transform duration-500 group-hover:translate-x-2"
        >
          →
        </span>
      </span>
    </Link>
  );
}

export function PostGrid({
  posts,
  className,
}: {
  posts: PostSummary[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-articles-card-container gap-[2rem] bmd:gap-[4rem]",
        className
      )}
    >
      {posts.map((p) => (
        <PostCard key={p.slug} post={p} />
      ))}
    </div>
  );
}
