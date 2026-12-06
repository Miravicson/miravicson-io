import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { CreatedNotice } from "@/components/admin/created-notice";
import { DeleteButton } from "@/components/admin/delete-button";
import { TextAreaField, TextField } from "@/components/admin/fields";
import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { getExperience, listOrganizations } from "@/lib/admin/content";
import {
  deleteHighlightAction,
  saveHighlightAction,
  saveOrganizationAction,
} from "../actions";
import { RoleForm } from "../role-form";

type Highlight = NonNullable<
  Awaited<ReturnType<typeof getExperience>>
>["highlights"][number];

function HighlightFields({
  experienceId,
  h,
}: {
  experienceId: string;
  h?: Highlight;
}) {
  return (
    <>
      <input type="hidden" name="id" value={h?.id ?? ""} />
      <input type="hidden" name="experience_id" value={experienceId} />
      <TextAreaField
        name="text_md"
        label="Highlight"
        rows={2}
        defaultValue={h?.text_md}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          name="metric"
          label="Metric"
          hint="e.g. 40% faster"
          defaultValue={h?.metric}
        />
        <TextField name="impact" label="Impact" defaultValue={h?.impact} />
        <TextField
          name="priority"
          type="number"
          label="Priority (1–5)"
          hint="1 = always on the CV"
          defaultValue={String(h?.priority ?? 3)}
        />
      </div>
    </>
  );
}

export default async function EditRolePage({
  params,
  searchParams,
}: PageProps<"/admin/experience/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [role, orgs] = await Promise.all([
    getExperience(id),
    listOrganizations(),
  ]);
  if (!role) notFound();
  const org = role.organization;
  return (
    <>
      <BackLink href="/admin/experience" label="Experience" />
      <PageHeader title={`${role.title} · ${org.name}`} />
      <CreatedNotice searchParams={searchParams} what="Role" />
      <Section title="Role">
        <RoleForm role={role} orgs={orgs} />
      </Section>
      <Section
        title="Organisation"
        description="Shared by every role at this organisation."
      >
        <ActionForm action={saveOrganizationAction}>
          <input type="hidden" name="id" value={org.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="Name" defaultValue={org.name} />
            <TextField
              name="url"
              label="Website"
              hint="The company link on the Work page."
              defaultValue={org.url}
            />
            <TextField
              name="location"
              label="Location"
              defaultValue={org.location}
            />
            <TextField
              name="industry"
              label="Industry"
              defaultValue={org.industry}
            />
          </div>
        </ActionForm>
      </Section>
      <Section
        title="Highlights"
        description="Achievements for this role. Used by the CV (Phase 7); not shown on the site yet."
      >
        <div className="space-y-6">
          {role.highlights.map((h, i) => (
            <div key={h.id} className="rounded-lg border p-4">
              <p className="mb-2 text-sm font-medium text-muted-foreground">
                Highlight {i + 1}
              </p>
              <ActionForm
                action={saveHighlightAction}
                footer={
                  <DeleteButton
                    action={deleteHighlightAction}
                    confirmText="Delete this highlight?"
                  />
                }
              >
                <HighlightFields experienceId={role.id} h={h} />
              </ActionForm>
            </div>
          ))}
          <div className="rounded-lg border border-dashed p-4">
            <p className="mb-2 text-sm font-medium">Add a highlight</p>
            <ActionForm
              action={saveHighlightAction}
              submitLabel="Add highlight"
            >
              <HighlightFields experienceId={role.id} />
            </ActionForm>
          </div>
        </div>
      </Section>
    </>
  );
}
