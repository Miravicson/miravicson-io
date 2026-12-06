import Link from "next/link";
import { MediaThumb } from "@/components/admin/media-thumb";
import { MediaUploader } from "@/components/admin/media-uploader";
import { PageHeader, Section } from "@/components/admin/section";
import { listMediaWithUsage } from "@/lib/admin/media";

const SOURCE: Record<string, string> = {
  supabase: "Storage",
  external: "External",
  s3: "S3",
};

export default async function MediaPage({
  searchParams,
}: PageProps<"/admin/media">) {
  const [media, { deleted }] = await Promise.all([
    listMediaWithUsage(),
    searchParams,
  ]);
  return (
    <>
      <PageHeader
        title="Media"
        description="Images and PDFs used across the site. Pick them in the project and profile forms."
      />
      {deleted ? (
        <p
          role="status"
          className="mb-6 rounded-md border bg-card px-4 py-2 text-sm text-muted-foreground"
        >
          {deleted === "orphan"
            ? "Deleted. The file itself couldn't be removed from Storage; it is no longer listed anywhere."
            : "Deleted."}
        </p>
      ) : null}
      <Section title="Upload">
        <MediaUploader />
      </Section>
      <Section title={`Library (${media.length})`}>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((m) => (
            <li key={m.id}>
              <Link
                href={`/admin/media/${m.id}`}
                className="group block overflow-hidden rounded-lg border hover:ring-1 hover:ring-ring"
              >
                <MediaThumb url={m.url} mime={m.mime} className="aspect-4/3" />
                <div className="space-y-0.5 p-2 text-xs">
                  <p className="truncate text-sm font-medium group-hover:underline">
                    {m.alt || "(no alt text)"}
                  </p>
                  <p className="text-muted-foreground">
                    {SOURCE[m.provider] ?? m.provider}
                    {m.width && m.height ? ` · ${m.width}×${m.height}` : ""}
                  </p>
                  <p
                    className={
                      m.uses ? "text-foreground" : "text-muted-foreground"
                    }
                  >
                    {m.uses
                      ? `Used in ${m.uses} place${m.uses === 1 ? "" : "s"}`
                      : "Not used"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
