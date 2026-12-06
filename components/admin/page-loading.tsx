import { cn } from "@/lib/utils";

/** One shimmering placeholder bar. */
function Bar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-md bg-muted",
        "motion-safe:animate-shimmer motion-safe:bg-[length:200%_100%] motion-safe:bg-linear-to-r motion-safe:from-muted motion-safe:via-accent motion-safe:to-muted",
        "motion-reduce:animate-pulse",
        className
      )}
    />
  );
}

/** A form card; `rows` are the input widths (distinct, used as keys). */
function CardSkeleton({ rows }: { rows: string[] }) {
  return (
    <div className="space-y-5 rounded-xl border bg-card p-6">
      <Bar className="h-5 w-40" />
      {rows.map((width) => (
        <div key={width} className="space-y-2">
          <Bar className="h-3.5 w-24" />
          <Bar className={cn("h-9", width)} />
        </div>
      ))}
    </div>
  );
}

/**
 * The fallback every admin route shows while its page loads: a skeleton in
 * the shape of an admin page (title, description, form cards). It fades in
 * after a short delay, so quick loads don't flash it.
 *
 * Admin pages read the session (request-time data), so each page folder has
 * a loading.tsx that renders this. A boundary only shows again when you move
 * *into* its own folder, so one at app/admin/ doesn't cover moving between
 * admin pages: without a boundary per folder, those navigations wait for the
 * data, and Next's instant-navigation check warns in dev.
 */
export function AdminPageLoading() {
  return (
    <div role="status" aria-live="polite" className="animate-delayed-fade">
      <span className="sr-only">Loading…</span>
      <div aria-hidden className="space-y-8">
        <div className="space-y-3">
          <Bar className="h-8 w-56" />
          <Bar className="h-4 w-full max-w-md" />
        </div>
        <CardSkeleton rows={["w-full", "w-11/12", "w-2/3"]} />
        <CardSkeleton rows={["w-full", "w-1/2"]} />
      </div>
    </div>
  );
}
