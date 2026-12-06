"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/profile", label: "Profile & About" },
  { href: "/admin/seo", label: "SEO" },
  { href: "/admin/social-links", label: "Social links" },
  { href: "/admin/posts", label: "Posts" },
  { href: "/admin/topics", label: "Topics" },
  { href: "/admin/series", label: "Series" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/experience", label: "Experience" },
  { href: "/admin/skills", label: "Skills" },
  { href: "/admin/tags", label: "Skill tags" },
  { href: "/admin/cv", label: "CV sections" },
  { href: "/admin/media", label: "Media" },
];

/**
 * The current path is request-time data on dynamic routes (/admin/x/[id]),
 * so the highlighted nav streams in; the fallback is the same nav without a
 * highlight.
 */
export function AdminNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <ActiveNav />
    </Suspense>
  );
}

function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-1 md:flex-col">
      {LINKS.map(({ href, label }) => {
        const active =
          pathname !== null &&
          (href === "/admin" ? pathname === href : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm hover:bg-accent",
              active && "bg-accent font-medium"
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
