import { updatePrivateAction, updateProfileAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { TextAreaField, TextField } from "@/components/admin/fields";
import { MediaSelect } from "@/components/admin/media-select";
import { PageHeader, Section } from "@/components/admin/section";
import { getMediaOptions } from "@/lib/admin/content";
import { getProfileForEdit } from "@/lib/admin/profile";

export default async function ProfilePage() {
  const [{ profile: p, private: priv }, media] = await Promise.all([
    getProfileForEdit(),
    getMediaOptions(),
  ]);
  return (
    <>
      <PageHeader
        title="Profile & About"
        description="Shown in the header, the home page hero and the About page."
      />
      <Section title="Profile">
        <ActionForm action={updateProfileAction}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="Name" defaultValue={p.name} />
            <TextField
              name="designation"
              label="Designation"
              hint="Under your name in the header."
              defaultValue={p.designation}
            />
          </div>
          <TextAreaField
            name="headline"
            label="Hero heading"
            rows={3}
            hint="The big heading on the home page. One line per row; the last line never wraps."
            defaultValue={p.headline}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="email"
              type="email"
              label="Public email"
              defaultValue={p.email}
            />
            <TextField
              name="location"
              label="Location"
              defaultValue={p.location}
            />
            <TextField
              name="github_username"
              label="GitHub username"
              hint="Used for the Latest Code section."
              defaultValue={p.github_username}
            />
            <TextField
              name="resume_url"
              label="Résumé URL"
              defaultValue={p.resume_url}
            />
            <TextField
              name="current_project"
              label="Current project"
              defaultValue={p.current_project}
            />
            <TextField
              name="current_project_url"
              label="Current project URL"
              defaultValue={p.current_project_url}
            />
          </div>
          <MediaSelect
            name="avatar_id"
            label="Profile picture"
            hint="On the About page."
            defaultValue={p.avatar_id}
            options={media}
          />
          <TextAreaField
            name="about_title"
            label="About: intro line"
            rows={2}
            defaultValue={p.about_title}
          />
          <TextAreaField
            name="about_md"
            label="About: text"
            rows={14}
            hint="Separate paragraphs with a blank line."
            defaultValue={p.about_md}
          />
        </ActionForm>
      </Section>
      <Section
        title="Private details"
        description="Never shown on the site. Readable only when signed in as admin."
      >
        <ActionForm action={updatePrivateAction}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="phone" label="Phone" defaultValue={priv.phone} />
            <TextField
              name="address"
              label="Address"
              defaultValue={priv.address}
            />
          </div>
        </ActionForm>
      </Section>
    </>
  );
}
