import { notFound } from "next/navigation";
import { CreatedNotice } from "@/components/admin/created-notice";
import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { getSkill } from "@/lib/admin/content";
import { SkillForm } from "../skill-form";

export default async function EditSkillPage({
  params,
  searchParams,
}: PageProps<"/admin/skills/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const skill = await getSkill(id);
  if (!skill) notFound();
  return (
    <>
      <BackLink href="/admin/skills" label="Skills" />
      <PageHeader title={skill.name} />
      <CreatedNotice searchParams={searchParams} what="Skill" />
      <Section title="Skill">
        <SkillForm skill={skill} />
      </Section>
    </>
  );
}
