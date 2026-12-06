import { NewButton } from "@/components/admin/new-button";
import { PageHeader } from "@/components/admin/section";
import { SortableList } from "@/components/admin/sortable-list";
import { listExperiences } from "@/lib/admin/content";

const year = (d: string | null) => (d ? d.slice(0, 4) : "Present");

export default async function ExperiencePage() {
  const roles = await listExperiences();
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Experience"
          description="Roles in the order shown on the Work page (most recent first)."
        />
        <NewButton href="/admin/experience/new" label="New role" />
      </div>
      <SortableList
        table="experiences"
        items={roles.map((r) => ({
          id: r.id,
          title: `${r.title} · ${r.organization.name}`,
          subtitle: `${year(r.start_date)} – ${year(r.end_date)}`,
          href: `/admin/experience/${r.id}`,
          toggles: [
            { field: "is_visible", label: "Visible", value: r.is_visible },
          ],
        }))}
      />
    </>
  );
}
