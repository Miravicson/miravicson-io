import Link from "next/link";
import { PageHeader, Section } from "@/components/admin/section";
import { getDashboardCounts } from "@/lib/admin/profile";

export default async function AdminDashboard() {
  const c = await getDashboardCounts();
  const stats = [
    { label: "Projects", value: c.projects, href: "/admin/projects" },
    { label: "Roles", value: c.experiences, href: "/admin/experience" },
    { label: "Skills", value: c.skills, href: "/admin/skills" },
    { label: "Media", value: c.media, href: "/admin/media" },
    {
      label: "Social links",
      value: c.socialLinks,
      href: "/admin/social-links",
    },
  ];
  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Signed in as ${c.email}. Saved changes appear on the site straight away.`}
      />
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <div className="text-2xl font-semibold">{s.value}</div>
            <div className="text-sm text-muted-foreground">
              {s.href ? <Link href={s.href}>{s.label}</Link> : s.label}
            </div>
          </div>
        ))}
      </div>
      <Section title="Edit">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <Link className="underline" href="/admin/profile">
              Profile &amp; About
            </Link>
            : name, designation, hero heading, about text, private contact
            details.
          </li>
          <li>
            <Link className="underline" href="/admin/seo">
              SEO
            </Link>
            : page title, description, keywords, share-card fields.
          </li>
          <li>
            <Link className="underline" href="/admin/social-links">
              Social links
            </Link>
            : header, footer and About-page links.
          </li>
          <li>
            <Link className="underline" href="/admin/projects">
              Projects
            </Link>
            : order, featured, images.
          </li>
          <li>
            <Link className="underline" href="/admin/experience">
              Experience
            </Link>
            : roles, organisations, highlights.
          </li>
          <li>
            <Link className="underline" href="/admin/skills">
              Skills
            </Link>
            : icons, tech stack order.
          </li>
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          Projects, roles, skills and the media library arrive in the next admin
          releases (Phase 3b/3c).
        </p>
      </Section>
    </>
  );
}
