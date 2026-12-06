import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { CreatedNotice } from "@/components/admin/created-notice";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  CheckboxGroupField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import {
  getExperience,
  listOrganizations,
  listSkills,
} from "@/lib/admin/content";
import { getRoleSkillLinks } from "@/lib/admin/cv";
import {
  deleteHighlightAction,
  highlightsFromSummaryAction,
  saveHighlightAction,
  saveOrganizationAction,
  saveRoleSkillsAction,
} from "../actions";
import { RoleForm } from "../role-form";

type Highlight = NonNullable<
  Awaited<ReturnType<typeof getExperience>>
>["highlights"][number];

type Option = { value: string; label: string };

/** Impacts from the CV plan; free text is still accepted. */
const IMPACTS = [
  "cost",
  "revenue",
  "performance",
  "scale",
  "quality",
  "reliability",
  "security",
  "team",
  "delivery",
  "customer",
];

function HighlightFields({
  experienceId,
  h,
  skills,
  skillIds = [],
}: {
  experienceId: string;
  h?: Highlight;
  skills: Option[];
  skillIds?: string[];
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
        <TextField
          name="impact"
          label="Impact"
          hint={IMPACTS.slice(0, 5).join(", ") + "…"}
          defaultValue={h?.impact}
        />
        <TextField
          name="priority"
          type="number"
          label="Priority (1–5)"
          hint="1 = always on the CV"
          defaultValue={String(h?.priority ?? 3)}
        />
      </div>
      <CheckboxGroupField
        name="skill_ids"
        label="Skills shown"
        hint="Lenses score a highlight by the domains of these skills."
        emptyText="Pick the role's skills above first."
        options={skills}
        defaultValue={skillIds}
      />
    </>
  );
}

export default async function EditRolePage({
  params,
  searchParams,
}: PageProps<"/admin/experience/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [role, orgs, allSkills, links] = await Promise.all([
    getExperience(id),
    listOrganizations(),
    listSkills(),
    getRoleSkillLinks(id),
  ]);
  if (!role) notFound();
  const org = role.organization;
  const skillOptions = allSkills.map((s) => ({
    value: s.id,
    label: s.name,
    group: s.kind === "technical" ? "Technical" : "Non-technical",
  }));
  const used = new Set(links.role);
  const roleSkills = allSkills
    .filter((s) => used.has(s.id))
    .map((s) => ({ value: s.id, label: s.name }));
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
        title="Skills used"
        description="Technical and non-technical skills from this role. Highlights choose from these."
      >
        <ActionForm action={saveRoleSkillsAction} submitLabel="Save skills">
          <input type="hidden" name="experience_id" value={role.id} />
          <CheckboxGroupField
            name="skill_ids"
            label="Skills"
            emptyText="No skills yet: add them under Skills."
            options={skillOptions}
            defaultValue={links.role}
          />
        </ActionForm>
      </Section>
      <Section
        title="Highlights"
        description="One achievement or responsibility each: the units the CV chooses from. Priority 1 always makes the CV; 5 only when there's room."
      >
        <div className="space-y-6">
          {role.highlights.length === 0 && role.summary_md ? (
            <div className="rounded-lg border border-dashed p-4">
              <p className="mb-2 text-sm text-muted-foreground">
                Start from the summary: each sentence becomes a draft highlight
                you can edit, merge or delete.
              </p>
              <ActionForm
                action={highlightsFromSummaryAction}
                submitLabel="Split the summary into highlights"
              >
                <input type="hidden" name="experience_id" value={role.id} />
              </ActionForm>
            </div>
          ) : null}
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
                <HighlightFields
                  experienceId={role.id}
                  h={h}
                  skills={roleSkills}
                  skillIds={links.byHighlight[h.id]}
                />
              </ActionForm>
            </div>
          ))}
          <div className="rounded-lg border border-dashed p-4">
            <p className="mb-2 text-sm font-medium">Add a highlight</p>
            <ActionForm
              action={saveHighlightAction}
              submitLabel="Add highlight"
            >
              <HighlightFields experienceId={role.id} skills={roleSkills} />
            </ActionForm>
          </div>
        </div>
      </Section>
    </>
  );
}
