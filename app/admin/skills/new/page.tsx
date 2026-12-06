import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { SkillForm } from "../skill-form";

export default function NewSkillPage() {
  return (
    <>
      <BackLink href="/admin/skills" label="Skills" />
      <PageHeader
        title="New skill"
        description="Added at the end of the list."
      />
      <Section title="Skill">
        <SkillForm />
      </Section>
    </>
  );
}
