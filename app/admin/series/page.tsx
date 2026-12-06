import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import { TextAreaField, TextField } from "@/components/admin/fields";
import { MediaSelect } from "@/components/admin/media-select";
import { PageHeader, Section } from "@/components/admin/section";
import { getMediaOptions } from "@/lib/admin/content";
import { listSeries } from "@/lib/admin/posts";
import { deleteSeriesAction, saveSeriesAction } from "./actions";

type Series = Awaited<ReturnType<typeof listSeries>>[number];

function SeriesFields({
  series,
  media,
}: {
  series?: Series;
  media: Awaited<ReturnType<typeof getMediaOptions>>;
}) {
  return (
    <>
      <input type="hidden" name="id" value={series?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" defaultValue={series?.title} />
        <TextField
          name="slug"
          label="Slug"
          hint="Lowercase, dashes."
          defaultValue={series?.slug}
        />
      </div>
      <TextAreaField
        name="description_md"
        label="Description"
        rows={3}
        defaultValue={series?.description_md}
      />
      <MediaSelect
        name="cover_id"
        label="Cover"
        defaultValue={series?.cover_id ?? null}
        options={media}
      />
    </>
  );
}

export default async function SeriesPage() {
  const [series, media] = await Promise.all([listSeries(), getMediaOptions()]);
  return (
    <>
      <PageHeader
        title="Series"
        description="Groups of posts read in order. Add a post to a series from its form, with its part number."
      />
      <Section title="Add a series">
        <ActionForm action={saveSeriesAction} submitLabel="Add series">
          <SeriesFields media={media} />
        </ActionForm>
      </Section>
      {series.map((s) => (
        <Section
          key={s.id}
          title={s.title}
          description={`${s.posts} post${s.posts === 1 ? "" : "s"}`}
        >
          <ActionForm
            action={saveSeriesAction}
            footer={
              <DeleteButton
                action={deleteSeriesAction}
                confirmText={`Delete the series "${s.title}"? Its posts stay, outside any series.`}
              />
            }
          >
            <SeriesFields series={s} media={media} />
          </ActionForm>
        </Section>
      ))}
    </>
  );
}
