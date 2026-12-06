import { notFound } from "next/navigation";
import { CreatedNotice } from "@/components/admin/created-notice";
import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { getMediaOptions, getProject } from "@/lib/admin/content";
import { ProjectForm } from "../project-form";

export default async function EditProjectPage({
  params,
  searchParams,
}: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [project, media] = await Promise.all([
    getProject(id),
    getMediaOptions(),
  ]);
  if (!project) notFound();
  return (
    <>
      <BackLink href="/admin/projects" label="Projects" />
      <PageHeader title={project.title} />
      <CreatedNotice searchParams={searchParams} what="Project" />
      <Section title="Project">
        <ProjectForm project={project} media={media} />
      </Section>
    </>
  );
}
