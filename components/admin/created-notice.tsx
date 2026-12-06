/** Shown once after a create redirects to the edit page (?created=1). */
export async function CreatedNotice({
  searchParams,
  what,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  what: string;
}) {
  const { created } = await searchParams;
  if (created !== "1") return null;
  return (
    <p
      role="status"
      className="mb-6 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground"
    >
      {what} created. You can keep editing below.
    </p>
  );
}
