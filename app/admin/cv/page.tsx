import type { ReactNode } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  CheckboxField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { PageHeader, Section } from "@/components/admin/section";
import { type CvRow, listCvSections } from "@/lib/admin/cv";
import type { CvSection } from "@/lib/admin/schemas";
import { deleteCvItemAction, saveCvItemAction } from "./actions";

type Fields<T extends CvSection> = (row?: CvRow<T>) => ReactNode;

const dates = (start?: string | null, end?: string | null) => (
  <div className="grid grid-cols-2 gap-4">
    <TextField
      name="start_date"
      type="date"
      label="Start"
      defaultValue={start}
    />
    <TextField
      name="end_date"
      type="date"
      label="End"
      hint="Empty = ongoing."
      defaultValue={end}
    />
  </div>
);

const visible = (row?: { is_visible: boolean }) => (
  <CheckboxField
    name="is_visible"
    label="Show on the CV"
    defaultChecked={row?.is_visible ?? true}
  />
);

const FIELDS: { [T in CvSection]: Fields<T> } = {
  education: (r) => (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="institution"
          label="Institution"
          defaultValue={r?.institution}
        />
        <TextField name="url" label="Website" defaultValue={r?.url} />
        <TextField
          name="study_type"
          label="Degree"
          hint="e.g. B.Eng., MSc"
          defaultValue={r?.study_type}
        />
        <TextField name="area" label="Field of study" defaultValue={r?.area} />
      </div>
      {dates(r?.start_date, r?.end_date)}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="score"
          label="Grade"
          hint="e.g. Second Class Upper"
          defaultValue={r?.score}
        />
        <TextField
          name="courses"
          label="Notable courses"
          hint="Comma-separated."
          defaultValue={r?.courses.join(", ")}
        />
      </div>
      {visible(r)}
    </>
  ),
  certifications: (r) => (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Name" defaultValue={r?.name} />
        <TextField name="issuer" label="Issuer" defaultValue={r?.issuer} />
        <TextField
          name="issued_on"
          type="date"
          label="Issued"
          defaultValue={r?.issued_on}
        />
        <TextField
          name="credential_id"
          label="Credential ID"
          defaultValue={r?.credential_id}
        />
      </div>
      <TextField name="url" label="Verification link" defaultValue={r?.url} />
      {visible(r)}
    </>
  ),
  awards: (r) => (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="title" label="Title" defaultValue={r?.title} />
        <TextField
          name="awarder"
          label="Awarded by"
          defaultValue={r?.awarder}
        />
        <TextField
          name="awarded_on"
          type="date"
          label="Date"
          defaultValue={r?.awarded_on}
        />
      </div>
      <TextAreaField
        name="summary_md"
        label="Summary"
        rows={2}
        defaultValue={r?.summary_md}
      />
      {visible(r)}
    </>
  ),
  languages: (r) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField name="language" label="Language" defaultValue={r?.language} />
      <TextField
        name="fluency"
        label="Fluency"
        hint="e.g. Native, Professional working"
        defaultValue={r?.fluency}
      />
    </div>
  ),
  volunteering: (r) => (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          name="organization"
          label="Organisation"
          defaultValue={r?.organization}
        />
        <TextField name="position" label="Role" defaultValue={r?.position} />
        <TextField name="url" label="Website" defaultValue={r?.url} />
      </div>
      {dates(r?.start_date, r?.end_date)}
      <TextAreaField
        name="summary_md"
        label="Summary"
        rows={2}
        defaultValue={r?.summary_md}
      />
      {visible(r)}
    </>
  ),
};

const META: Record<
  CvSection,
  { title: string; one: string; label: (r: never) => string }
> = {
  education: {
    title: "Education",
    one: "education",
    label: (r: CvRow<"education">) => r.institution,
  },
  certifications: {
    title: "Certifications",
    one: "certification",
    label: (r: CvRow<"certifications">) => r.name,
  },
  awards: {
    title: "Awards",
    one: "award",
    label: (r: CvRow<"awards">) => r.title,
  },
  languages: {
    title: "Languages",
    one: "language",
    label: (r: CvRow<"languages">) => r.language,
  },
  volunteering: {
    title: "Volunteering",
    one: "volunteering role",
    label: (r: CvRow<"volunteering">) => r.organization,
  },
};

function CvSectionEditor<T extends CvSection>({
  table,
  rows,
}: {
  table: T;
  rows: CvRow<T>[];
}) {
  const fields = FIELDS[table] as Fields<T>;
  const meta = META[table];
  const save = saveCvItemAction.bind(null, table);
  const remove = deleteCvItemAction.bind(null, table);
  return (
    <Section title={`${meta.title} (${rows.length})`}>
      <div className="space-y-6">
        {rows.map((row) => (
          <div key={row.id} className="rounded-lg border p-4">
            <ActionForm
              action={save}
              footer={
                <DeleteButton
                  action={remove}
                  confirmText={`Delete "${meta.label(row as never)}"?`}
                />
              }
            >
              <input type="hidden" name="id" value={row.id} />
              {fields(row)}
            </ActionForm>
          </div>
        ))}
        <div className="rounded-lg border border-dashed p-4">
          <p className="mb-2 text-sm font-medium">Add {meta.one}</p>
          <ActionForm action={save} submitLabel="Add">
            <input type="hidden" name="id" value="" />
            {fields()}
          </ActionForm>
        </div>
      </div>
    </Section>
  );
}

export default async function CvSectionsPage() {
  const data = await listCvSections();
  return (
    <>
      <PageHeader
        title="CV sections"
        description="The parts of the CV that aren't roles or projects. Roles, highlights and skills are edited under Experience and Skills."
      />
      <CvSectionEditor table="education" rows={data.education} />
      <CvSectionEditor table="certifications" rows={data.certifications} />
      <CvSectionEditor table="awards" rows={data.awards} />
      <CvSectionEditor table="languages" rows={data.languages} />
      <CvSectionEditor table="volunteering" rows={data.volunteering} />
    </>
  );
}
