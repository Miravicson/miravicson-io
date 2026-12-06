import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import { SelectField, TextField } from "@/components/admin/fields";
import { PageHeader, Section } from "@/components/admin/section";
import { type CvTag, listCvTags } from "@/lib/admin/cv";
import {
  addSuggestedCvTagsAction,
  deleteCvTagAction,
  saveCvTagAction,
} from "./actions";

const GROUPS = [
  { value: "domain", label: "Domain (e.g. backend)" },
  { value: "category", label: "Category (e.g. database)" },
];

function TagFields({ tag }: { tag?: CvTag }) {
  return (
    <>
      <input type="hidden" name="id" value={tag?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-4">
        <TextField name="name" label="Name" defaultValue={tag?.name} />
        <TextField
          name="slug"
          label="Slug"
          hint={tag ? undefined : "Lowercase, dashes."}
          defaultValue={tag?.slug}
        />
        <SelectField
          name="group"
          label="Group"
          options={GROUPS}
          defaultValue={tag?.group ?? "domain"}
        />
        <TextField
          name="description"
          label="Description"
          defaultValue={tag?.description}
        />
      </div>
    </>
  );
}

function TagList({ title, tags }: { title: string; tags: CvTag[] }) {
  return (
    <Section title={`${title} (${tags.length})`}>
      {tags.length ? (
        <ul className="divide-y">
          {tags.map((t) => (
            <li key={t.id} className="py-4">
              <ActionForm
                action={saveCvTagAction}
                footer={
                  <>
                    <DeleteButton
                      action={deleteCvTagAction}
                      confirmText={`Delete "${t.name}"? It is removed from ${t.skills} skill(s) and every CV lens.`}
                    />
                    <span className="text-sm text-muted-foreground">
                      {t.skills} skill{t.skills === 1 ? "" : "s"}
                    </span>
                  </>
                }
              >
                <TagFields tag={t} />
              </ActionForm>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">None yet.</p>
      )}
    </Section>
  );
}

export default async function TagsPage() {
  const tags = await listCvTags();
  return (
    <>
      <PageHeader
        title="Skill tags"
        description="Domains (frontend, backend, data…) and categories (language, database…) group your skills. CV lenses weigh domains to pick what to show. Blog topics are managed under Topics."
      />
      <Section title="Add a tag">
        <ActionForm action={saveCvTagAction} submitLabel="Add tag">
          <TagFields />
        </ActionForm>
      </Section>
      {tags.length === 0 ? (
        <Section
          title="Start from the suggested set"
          description="9 domains and 7 categories from the CV plan. You can rename or delete them afterwards."
        >
          <ActionForm
            action={addSuggestedCvTagsAction}
            submitLabel="Add suggested tags"
          >
            {null}
          </ActionForm>
        </Section>
      ) : null}
      <TagList
        title="Domains"
        tags={tags.filter((t) => t.group === "domain")}
      />
      <TagList
        title="Categories"
        tags={tags.filter((t) => t.group === "category")}
      />
    </>
  );
}
