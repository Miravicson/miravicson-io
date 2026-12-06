import { ActionForm } from "@/components/admin/action-form";
import { TextField } from "@/components/admin/fields";
import { BackLink } from "@/components/admin/new-button";
import { PageHeader, Section } from "@/components/admin/section";
import { requireAdmin } from "@/lib/admin/auth";
import { createPostAction } from "../actions";

export default async function NewPostPage() {
  await requireAdmin();
  return (
    <>
      <BackLink href="/admin/posts" label="Posts" />
      <PageHeader
        title="New post"
        description="Starts as a draft. You write the text on the next page."
      />
      <Section title="Post">
        <ActionForm action={createPostAction} submitLabel="Create draft">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="title" label="Title" />
            <TextField
              name="slug"
              label="Slug"
              hint="The address: /articles/<slug>. Lowercase, dashes."
            />
          </div>
        </ActionForm>
      </Section>
    </>
  );
}
