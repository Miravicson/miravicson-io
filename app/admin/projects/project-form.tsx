import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  CheckboxField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { MediaSelect } from "@/components/admin/media-select";
import type { getProject, MediaOption } from "@/lib/admin/content";
import { deleteProjectAction, saveProjectAction } from "./actions";

type Project = NonNullable<Awaited<ReturnType<typeof getProject>>>;

export function ProjectForm({
  project,
  media,
}: {
  project?: Project;
  media: MediaOption[];
}) {
  return (
    <ActionForm
      action={saveProjectAction}
      submitLabel={project ? "Save" : "Create project"}
      footer={
        project ? (
          <DeleteButton
            action={deleteProjectAction}
            confirmText={`Delete the project "${project.title}"?`}
          />
        ) : null
      }
    >
      <input type="hidden" name="id" value={project?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" defaultValue={project?.title} />
        <TextField
          name="slug"
          label="Slug"
          hint="Lowercase, dashes: my-project"
          defaultValue={project?.slug}
        />
        <TextField name="url" label="Live URL" defaultValue={project?.url} />
        <TextField
          name="repo_url"
          label="Repository URL"
          defaultValue={project?.repo_url}
        />
        <TextField name="role" label="Your role" defaultValue={project?.role} />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            name="start_date"
            type="date"
            label="Start"
            defaultValue={project?.start_date}
          />
          <TextField
            name="end_date"
            type="date"
            label="End"
            defaultValue={project?.end_date}
          />
        </div>
      </div>
      <TextAreaField
        name="summary_md"
        label="Summary"
        rows={4}
        defaultValue={project?.summary_md}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <MediaSelect
          name="image_id"
          label="Image"
          hint="Thumbnail on the Projects page."
          defaultValue={project?.image_id ?? null}
          options={media}
        />
        <MediaSelect
          name="cover_image_id"
          label="Cover"
          hint="Large image for featured projects on the home page (falls back to the image)."
          defaultValue={project?.cover_image_id ?? null}
          options={media}
        />
      </div>
      <div className="flex flex-wrap gap-6">
        <CheckboxField
          name="is_visible"
          label="Visible on the site"
          defaultChecked={project?.is_visible ?? true}
        />
        <CheckboxField
          name="is_featured"
          label="Featured on the home page"
          defaultChecked={project?.is_featured ?? false}
        />
      </div>
    </ActionForm>
  );
}
