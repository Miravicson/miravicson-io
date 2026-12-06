import { NewButton } from "@/components/admin/new-button";
import { PageHeader } from "@/components/admin/section";
import { SortableList } from "@/components/admin/sortable-list";
import RefIcon from "@/components/icons/ref-icon";
import { listSkills } from "@/lib/admin/content";

export default async function SkillsPage() {
  const skills = await listSkills();
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Skills"
          description="Skills ticked “Tech stack” appear on the About page, in this order. Tag skills with domains (Skill tags) so CV lenses can choose them."
        />
        <NewButton href="/admin/skills/new" label="New skill" />
      </div>
      <SortableList
        table="skills"
        items={skills.map((s) => ({
          id: s.id,
          title: s.name,
          subtitle: s.tags.length ? s.tags.join(", ") : "No tags",
          href: `/admin/skills/${s.id}`,
          icon: <RefIcon icon={s.icon} className="size-5" />,
          toggles: [
            {
              field: "show_in_tech_stack",
              label: "Tech stack",
              value: s.show_in_tech_stack,
            },
          ],
        }))}
      />
    </>
  );
}
