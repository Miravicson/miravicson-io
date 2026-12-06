import { badgeVariants } from "@/components/ui/badge";
import type { PostStatus } from "@/lib/admin/schemas";

/** "2026-12-05 14:30 UTC" (stable on server and client). */
export function utcTime(iso: string | null) {
  return iso ? `${iso.slice(0, 16).replace("T", " ")} UTC` : "—";
}

/** A scheduled post whose time has passed is live. */
export function PostStatusBadge({
  status,
  publishedAt,
  now,
}: {
  status: PostStatus;
  publishedAt: string | null;
  now: number;
}) {
  const live =
    status === "scheduled" && publishedAt && Date.parse(publishedAt) <= now;
  const label = live ? "published (was scheduled)" : status;
  return (
    // A span (not Badge's div), so it can sit inside text such as a <p>.
    <span
      className={badgeVariants({
        variant:
          status === "published" || live
            ? "default"
            : status === "draft"
              ? "outline"
              : "secondary",
      })}
    >
      {label}
    </span>
  );
}
