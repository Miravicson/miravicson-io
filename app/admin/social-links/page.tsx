import {
  deleteSocialLinkAction,
  saveSocialLinkAction,
} from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { DeleteButton } from "@/components/admin/delete-button";
import { CheckboxField, TextField } from "@/components/admin/fields";
import { PageHeader, Section } from "@/components/admin/section";
import { getSocialLinksForEdit } from "@/lib/admin/profile";

type Link = Awaited<ReturnType<typeof getSocialLinksForEdit>>[number];

function LinkFields({ link, nextOrder }: { link?: Link; nextOrder: number }) {
  return (
    <>
      <input type="hidden" name="id" value={link?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          name="network"
          label="Network"
          hint="Key, e.g. github"
          defaultValue={link?.network}
        />
        <TextField name="label" label="Label" defaultValue={link?.label} />
        <TextField
          name="sort_order"
          type="number"
          label="Order"
          defaultValue={String(link?.sort_order ?? nextOrder)}
        />
      </div>
      <TextField name="url" label="URL" defaultValue={link?.url} />
      <TextField
        name="icon"
        label="Icon"
        hint="iconify:<set>:<name>, e.g. iconify:simple-icons:github"
        defaultValue={link?.icon}
      />
      <div className="flex flex-wrap gap-6">
        <CheckboxField
          name="show_in_header"
          label="Header"
          defaultChecked={link?.show_in_header ?? true}
        />
        <CheckboxField
          name="show_in_footer"
          label="Footer"
          defaultChecked={link?.show_in_footer ?? true}
        />
        <CheckboxField
          name="show_on_cv"
          label="CV"
          defaultChecked={link?.show_on_cv ?? true}
        />
      </div>
    </>
  );
}

export default async function SocialLinksPage() {
  const links = await getSocialLinksForEdit();
  const nextOrder = links.length
    ? Math.max(...links.map((l) => l.sort_order)) + 1
    : 0;
  return (
    <>
      <PageHeader
        title="Social links"
        description="All links appear on the About page. The header and footer currently show icons for Instagram, Twitter and LinkedIn only."
      />
      {links.map((link) => (
        <Section key={link.id} title={link.label}>
          <ActionForm
            action={saveSocialLinkAction}
            footer={
              <DeleteButton
                action={deleteSocialLinkAction}
                confirmText={`Delete the ${link.label} link?`}
              />
            }
          >
            <LinkFields link={link} nextOrder={nextOrder} />
          </ActionForm>
        </Section>
      ))}
      <Section title="Add a link">
        <ActionForm action={saveSocialLinkAction} submitLabel="Add link">
          <LinkFields nextOrder={nextOrder} />
        </ActionForm>
      </Section>
    </>
  );
}
