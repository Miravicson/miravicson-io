import Link from "next/link";
import { cn } from "@/lib/utils";

const chip =
  "inline-flex items-center rounded-full border border-secondary-text/30 px-3 py-1 text-[0.8125rem] leading-none text-paragraph-text transition-colors hover:border-primary-text hover:text-primary-text";

/** Topic links (`/articles/tags/<slug>`), optionally with post counts. */
export function TopicChips({
  topics,
  active,
  className,
}: {
  topics: { slug: string; name: string; count?: number }[];
  active?: string;
  className?: string;
}) {
  if (!topics.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {topics.map((t) => (
        <li key={t.slug}>
          <Link
            href={`/articles/tags/${t.slug}`}
            aria-current={t.slug === active ? "page" : undefined}
            className={cn(
              chip,
              t.slug === active &&
                "border-primary-text bg-primary-text text-bottom-background hover:text-bottom-background"
            )}
          >
            {t.name}
            {t.count ? (
              <span className="ml-1.5 opacity-60">{t.count}</span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
