import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { getMediaOptions } from "@/lib/admin/content";
import { ProjectForm } from "../project-form";

export default async function NewProjectPage() {
  const media = await getMediaOptions();
  return (
    <>
      <BackLink href="/admin/projects" label="Projects" />
      <PageHeader
        title="New project"
        description="Added at the end of the list."
      />
      <Section title="Project">
        <ProjectForm media={media} />
      </Section>
    </>
  );
}
