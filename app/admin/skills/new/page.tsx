import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { listCvTags } from "@/lib/admin/cv";
import { SkillForm } from "../skill-form";

export default async function NewSkillPage() {
  const tags = await listCvTags();
  return (
    <>
      <BackLink href="/admin/skills" label="Skills" />
      <PageHeader
        title="New skill"
        description="Added at the end of the list."
      />
      <Section title="Skill">
        <SkillForm tags={tags} />
      </Section>
    </>
  );
}
