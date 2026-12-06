import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { CopyButton } from "@/components/admin/copy-button";
import { TextAreaField, TextField } from "@/components/admin/fields";
import { MediaThumb } from "@/components/admin/media-thumb";
import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { getMediaDetail } from "@/lib/admin/media";
import { toMediaRef } from "@/lib/storage";
import { formatBytes } from "@/lib/storage/limits";
import { saveMediaMetaAction } from "../actions";
import { DeleteMedia } from "./delete-media";

export default async function MediaDetailPage({
  params,
}: PageProps<"/admin/media/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const m = await getMediaDetail(id);
  if (!m) notFound();
  const facts = [
    ["Source", m.provider === "supabase" ? "Supabase Storage" : m.provider],
    ["Type", m.mime ?? "—"],
    ["Size", formatBytes(m.size_bytes)],
    ["Dimensions", m.width && m.height ? `${m.width} × ${m.height}` : "—"],
    ["Added", new Date(m.created_at).toLocaleDateString("en-GB")],
  ];
  return (
    <>
      <BackLink href="/admin/media" label="Media" />
      <PageHeader title={m.alt || "(no alt text)"} />
      <div className="mb-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <MediaThumb
          url={m.url}
          mime={m.mime}
          className="max-h-[28rem] min-h-48 rounded-xl border [&>img]:object-contain"
        />
        <div className="space-y-4 text-sm">
          <dl className="space-y-1">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="truncate">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            <CopyButton value={toMediaRef(m.id)} label="Copy media ref" />
            {m.url ? <CopyButton value={m.url} label="Copy URL" /> : null}
          </div>
          {m.url ? (
            <a
              href={m.url}
              target="_blank"
              rel="noreferrer"
              className="block truncate underline"
            >
              Open file
            </a>
          ) : (
            <p className="text-destructive">This row has no usable file.</p>
          )}
        </div>
      </div>
      <Section title="Details">
        <ActionForm action={saveMediaMetaAction}>
          <input type="hidden" name="id" value={m.id} />
          <TextField
            name="alt"
            label="Alt text"
            hint="Describes the image for screen readers and when it fails to load."
            defaultValue={m.alt}
          />
          <TextAreaField
            name="caption"
            label="Caption"
            rows={2}
            defaultValue={m.caption}
          />
        </ActionForm>
      </Section>
      <Section title={`Used in (${m.uses.length})`}>
        {m.uses.length ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {m.uses.map((u) => (
              <li key={`${u.label}-${u.href}`}>
                {u.href ? (
                  <Link href={u.href} className="underline">
                    {u.label}
                  </Link>
                ) : (
                  u.label
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Not used anywhere.</p>
        )}
      </Section>
      <Section title="Delete">
        <DeleteMedia id={m.id} inUse={m.uses.length > 0} />
      </Section>
    </>
  );
}
