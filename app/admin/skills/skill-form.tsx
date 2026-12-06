import { replaceIDs } from "@iconify/utils";
import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  CheckboxField,
  CheckboxGroupField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { IconPicker } from "@/components/admin/icon-picker";
import { type IconMatch, resolveIcon } from "@/components/icons/ref-icon";
import type { getSkill } from "@/lib/admin/content";
import type { CvTag } from "@/lib/admin/cv";
import { deleteSkillAction, saveSkillAction } from "./actions";

type Skill = NonNullable<Awaited<ReturnType<typeof getSkill>>>;

function currentIcon(ref: string | null | undefined): IconMatch | null {
  const svg = resolveIcon(ref);
  if (!ref || !svg) return null;
  return {
    ref,
    name: ref.split(":").pop() ?? "",
    viewBox: svg.attributes.viewBox,
    body: replaceIDs(svg.body),
  };
}

export function SkillForm({
  skill,
  tags,
  tagIds = [],
}: {
  skill?: Skill;
  tags: CvTag[];
  tagIds?: string[];
}) {
  return (
    <ActionForm
      action={saveSkillAction}
      submitLabel={skill ? "Save" : "Create skill"}
      footer={
        skill ? (
          <DeleteButton
            action={deleteSkillAction}
            confirmText={`Delete the skill "${skill.name}"?`}
          />
        ) : null
      }
    >
      <input type="hidden" name="id" value={skill?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="name" label="Name" defaultValue={skill?.name} />
        <TextField
          name="slug"
          label="Slug"
          hint="Lowercase, dashes: node-js"
          defaultValue={skill?.slug}
        />
        <SelectField
          name="kind"
          label="Kind"
          defaultValue={skill?.kind ?? "technical"}
          options={[
            { value: "technical", label: "Technical" },
            { value: "non_technical", label: "Non-technical" },
          ]}
        />
      </div>
      <IconPicker
        name="icon"
        label="Icon"
        defaultValue={skill?.icon ?? null}
        current={currentIcon(skill?.icon)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="aliases"
          label="Aliases"
          hint="Comma-separated, e.g. JS, ECMAScript"
          defaultValue={skill?.aliases.join(", ")}
        />
        <TextField
          name="proficiency"
          type="number"
          label="Proficiency (1–5)"
          defaultValue={skill?.proficiency?.toString()}
        />
      </div>
      <CheckboxGroupField
        name="tag_ids"
        label="Tags"
        hint="Domains decide which CV lenses favour this skill."
        emptyText="No domains or categories yet: add them under Skill tags."
        defaultValue={tagIds}
        options={tags.map((t) => ({
          value: t.id,
          label: t.name,
          group: t.group === "domain" ? "Domains" : "Categories",
        }))}
      />
      <TextAreaField
        name="description_md"
        label="Description"
        rows={3}
        defaultValue={skill?.description_md}
      />
      <CheckboxField
        name="show_in_tech_stack"
        label="Show in the About page's tech stack"
        defaultChecked={skill?.show_in_tech_stack ?? true}
      />
    </ActionForm>
  );
}
