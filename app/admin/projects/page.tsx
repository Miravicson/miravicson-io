import { NewButton } from "@/components/admin/new-button";
import { PageHeader } from "@/components/admin/section";
import { SortableList } from "@/components/admin/sortable-list";
import { listProjects } from "@/lib/admin/content";

export default async function ProjectsPage() {
  const projects = await listProjects();
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Projects"
          description="Drag (or use the arrows) to set the order on the site. Featured projects also appear on the home page."
        />
        <NewButton href="/admin/projects/new" label="New project" />
      </div>
      <SortableList
        table="projects"
        items={projects.map((p) => ({
          id: p.id,
          title: p.title,
          subtitle: p.url ?? p.slug,
          href: `/admin/projects/${p.id}`,
          toggles: [
            { field: "is_featured", label: "Featured", value: p.is_featured },
            { field: "is_visible", label: "Visible", value: p.is_visible },
          ],
        }))}
      />
    </>
  );
}
