import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  CheckboxField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { MediaSelect } from "@/components/admin/media-select";
import { BodyField } from "@/components/admin/post-editor/body-field";
import {
  PublishAtField,
  TopicsField,
} from "@/components/admin/post-editor/publish-fields";
import type { MediaOption } from "@/lib/admin/content";
import type { PostForEdit } from "@/lib/admin/posts";
import { POST_STATUSES } from "@/lib/admin/schemas";
import { deletePostAction, savePostAction } from "../actions";

const STATUS_LABELS = {
  draft: "Draft (only you can see it)",
  scheduled: "Scheduled (goes live at the publish time)",
  published: "Published",
  archived: "Archived (reachable by URL, not listed)",
} as const;

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-4 rounded-xl border bg-card p-5">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

export function PostForm({
  post,
  media,
  topics,
  series,
}: {
  post: PostForEdit;
  media: MediaOption[];
  topics: { id: string; name: string }[];
  series: { id: string; title: string }[];
}) {
  return (
    <ActionForm
      action={savePostAction}
      submitLabel="Save"
      footer={
        <DeleteButton
          action={deletePostAction}
          confirmText={`Delete the post "${post.title}" and its revisions? Its address stops working.`}
        />
      }
    >
      <input type="hidden" name="id" value={post.id} />
      <div className="space-y-6">
        <div className="min-w-0 space-y-4">
          <TextField name="title" label="Title" defaultValue={post.title} />
          <TextField
            name="subtitle"
            label="Subtitle"
            defaultValue={post.subtitle}
          />
          <BodyField name="body_md" defaultValue={post.body_md} media={media} />
          <TextField
            name="revision_note"
            label="Revision note"
            hint="Optional: what changed in this save (shown in the history)."
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Group title="Publishing">
            <SelectField
              name="status"
              label="Status"
              defaultValue={post.status}
              options={POST_STATUSES.map((s) => ({
                value: s,
                label: STATUS_LABELS[s],
              }))}
            />
            <PublishAtField
              name="published_at"
              label="Publish date"
              defaultValue={post.published_at}
            />
            <TextField
              name="slug"
              label="Slug"
              hint="Changing it keeps the old address working (it redirects)."
              defaultValue={post.slug}
            />
            <CheckboxField
              name="is_featured"
              label="Featured"
              defaultChecked={post.is_featured}
            />
            <CheckboxField
              name="show_toc"
              label="Show a table of contents"
              defaultChecked={post.show_toc}
            />
            <CheckboxField
              name="show_on_cv"
              label="List under Publications on the CV"
              defaultChecked={post.show_on_cv}
            />
          </Group>

          <Group title="Listing">
            <TextAreaField
              name="excerpt"
              label="Excerpt"
              rows={3}
              hint="Shown in lists and previews. Empty: the first paragraph."
              defaultValue={post.excerpt}
            />
            <MediaSelect
              name="cover_id"
              label="Cover image"
              defaultValue={post.cover_id}
              options={media}
            />
            <TextField
              name="cover_alt"
              label="Cover alt text"
              hint="Empty: the image's alt text from the library."
              defaultValue={post.cover_alt}
            />
          </Group>

          <Group title="Topics & series">
            <TopicsField topics={topics} defaultValue={post.tag_ids} />
            <TextField
              name="new_topics"
              label="New topics"
              hint="Comma-separated; created when you save."
            />
            <SelectField
              name="series_id"
              label="Series"
              emptyLabel="None"
              defaultValue={post.series_id}
              options={series.map((s) => ({ value: s.id, label: s.title }))}
            />
            <TextField
              name="series_order"
              label="Part number"
              type="number"
              defaultValue={
                post.series_order === null ? "" : String(post.series_order)
              }
            />
          </Group>

          <Group title="SEO">
            <TextField
              name="seo_title"
              label="Title for search engines"
              hint="Empty: the post title."
              defaultValue={post.seo_title}
            />
            <TextAreaField
              name="seo_description"
              label="Description"
              rows={3}
              hint="Empty: the excerpt."
              defaultValue={post.seo_description}
            />
            <TextField
              name="canonical_url"
              label="Canonical URL"
              hint="Only if the post was first published elsewhere."
              defaultValue={post.canonical_url}
            />
            <CheckboxField
              name="noindex"
              label="Hide from search engines"
              defaultChecked={post.noindex}
            />
          </Group>
        </div>
      </div>
    </ActionForm>
  );
}
