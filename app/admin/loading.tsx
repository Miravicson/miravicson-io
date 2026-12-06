/**
 * Every admin page reads the session (requireAdmin), which is request-time
 * data. The layout's Suspense covers the first load; this boundary covers
 * client navigations between admin pages, so they show this fallback at once
 * instead of waiting (Next's instant-navigation check flags pages without one).
 */
export default function AdminLoading() {
  return <p className="text-muted-foreground">Loading…</p>;
}
