import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import { TextField } from "@/components/admin/fields";
import { PageHeader, Section } from "@/components/admin/section";
import { listTopics } from "@/lib/admin/posts";
import { deleteTopicAction, saveTopicAction } from "./actions";

export default async function TopicsPage() {
  const topics = await listTopics();
  return (
    <>
      <PageHeader
        title="Topics"
        description="Tags for posts. You can also create topics from a post's form."
      />
      <Section title="Add a topic">
        <ActionForm action={saveTopicAction} submitLabel="Add topic">
          <input type="hidden" name="id" value="" />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField name="name" label="Name" />
            <TextField name="slug" label="Slug" hint="Lowercase, dashes." />
            <TextField name="description" label="Description" />
          </div>
        </ActionForm>
      </Section>
      <Section title={`Topics (${topics.length})`}>
        {topics.length ? (
          <ul className="divide-y">
            {topics.map((t) => (
              <li key={t.id} className="py-4">
                <ActionForm
                  action={saveTopicAction}
                  footer={
                    <>
                      <DeleteButton
                        action={deleteTopicAction}
                        confirmText={`Delete the topic "${t.name}"? It is removed from ${t.posts} post(s).`}
                      />
                      <span className="text-sm text-muted-foreground">
                        {t.posts} post{t.posts === 1 ? "" : "s"}
                      </span>
                    </>
                  }
                >
                  <input type="hidden" name="id" value={t.id} />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <TextField name="name" label="Name" defaultValue={t.name} />
                    <TextField name="slug" label="Slug" defaultValue={t.slug} />
                    <TextField
                      name="description"
                      label="Description"
                      defaultValue={t.description}
                    />
                  </div>
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No topics yet.</p>
        )}
      </Section>
    </>
  );
}
