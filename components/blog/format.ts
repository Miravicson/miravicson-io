/**
 * dd.MM.yyyy in UTC, so the date doesn't depend on the server's timezone.
 * (Intl.DateTimeFormat fails the prerender under Cache Components.)
 */
export function postDate(iso: string | null | undefined): string {
  if (!iso) return "Not published";
  const [y, m, d] = new Date(iso).toISOString().slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

export function readingTime(minutes: number | null | undefined): string | null {
  return minutes ? `${minutes} min read` : null;
}

/** "Updated …" is worth showing only for edits after the publish day. */
export function wasUpdated(published: string, updated: string | null): boolean {
  if (!published || !updated) return false;
  return (
    new Date(updated).getTime() - new Date(published).getTime() > 86_400_000
  );
}
