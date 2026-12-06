import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  CheckboxField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import type { getExperience, listOrganizations } from "@/lib/admin/content";
import { EMPLOYMENT_TYPES, WORK_MODES } from "@/lib/admin/schemas";
import { deleteExperienceAction, saveExperienceAction } from "./actions";

type Role = NonNullable<Awaited<ReturnType<typeof getExperience>>>;
type Org = Awaited<ReturnType<typeof listOrganizations>>[number];

const label = (v: string) =>
  v.replace("_", "-").replace(/^./, (c) => c.toUpperCase());

export function RoleForm({ role, orgs }: { role?: Role; orgs: Org[] }) {
  return (
    <ActionForm
      action={saveExperienceAction}
      submitLabel={role ? "Save" : "Create role"}
      footer={
        role ? (
          <DeleteButton
            action={deleteExperienceAction}
            confirmText={`Delete the role "${role.title}" and its highlights?`}
          />
        ) : null
      }
    >
      <input type="hidden" name="id" value={role?.id ?? ""} />
      <TextField name="title" label="Job title" defaultValue={role?.title} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="organization_id"
          label="Organisation"
          emptyLabel="— New organisation —"
          defaultValue={role?.organization_id}
          options={orgs.map((o) => ({ value: o.id, label: o.name }))}
        />
        <TextField
          name="new_organization"
          label="New organisation name"
          hint="Only used when “New organisation” is selected."
        />
        <SelectField
          name="employment_type"
          label="Employment type"
          defaultValue={role?.employment_type ?? "full_time"}
          options={EMPLOYMENT_TYPES.map((v) => ({ value: v, label: label(v) }))}
        />
        <SelectField
          name="work_mode"
          label="Work mode"
          emptyLabel="—"
          defaultValue={role?.work_mode}
          options={WORK_MODES.map((v) => ({ value: v, label: label(v) }))}
        />
        <TextField
          name="location"
          label="Location"
          defaultValue={role?.location}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            name="start_date"
            type="date"
            label="Start"
            defaultValue={role?.start_date}
          />
          <TextField
            name="end_date"
            type="date"
            label="End"
            hint="Empty = current role."
            defaultValue={role?.end_date}
          />
        </div>
      </div>
      <TextAreaField
        name="summary_md"
        label="Summary"
        rows={4}
        hint="Shown on the Work page."
        defaultValue={role?.summary_md}
      />
      <CheckboxField
        name="is_visible"
        label="Visible on the site"
        defaultChecked={role?.is_visible ?? true}
      />
    </ActionForm>
  );
}
