import { updateSeoAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { TextAreaField, TextField } from "@/components/admin/fields";
import { PageHeader, Section } from "@/components/admin/section";
import { getProfileForEdit } from "@/lib/admin/profile";

export default async function SeoPage() {
  const { seo } = await getProfileForEdit();
  return (
    <>
      <PageHeader
        title="SEO"
        description="Site-wide title, description and share-card details. Share images still come from app/opengraph-image.png and app/twitter-image.png."
      />
      <Section title="Search and sharing">
        <ActionForm action={updateSeoAction}>
          <TextField
            name="title"
            label="Page title"
            hint="Browser tab, search results and share cards."
            defaultValue={seo.title}
          />
          <TextAreaField
            name="description"
            label="Description"
            rows={3}
            defaultValue={seo.description}
          />
          <TextAreaField
            name="keywords"
            label="Keywords"
            rows={5}
            hint="One per line."
            defaultValue={seo.keywords.join("\n")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="baseUrl"
              label="Site URL"
              defaultValue={seo.baseUrl}
            />
            <TextField
              name="ogSiteName"
              label="Site name (Open Graph)"
              defaultValue={seo.ogSiteName}
            />
            <TextField
              name="twitterSite"
              label="X / Twitter handle"
              placeholder="@handle"
              defaultValue={seo.twitterSite}
            />
            <TextField name="author" label="Author" defaultValue={seo.author} />
          </div>
        </ActionForm>
      </Section>
    </>
  );
}
