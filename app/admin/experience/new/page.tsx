import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { listOrganizations } from "@/lib/admin/content";
import { RoleForm } from "../role-form";

export default async function NewRolePage() {
  const orgs = await listOrganizations();
  return (
    <>
      <BackLink href="/admin/experience" label="Experience" />
      <PageHeader
        title="New role"
        description="Added at the top of the list."
      />
      <Section title="Role">
        <RoleForm orgs={orgs} />
      </Section>
    </>
  );
}
