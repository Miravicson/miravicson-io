"use client";

import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { useIsAdmin } from "@/lib/supabase/use-is-admin";

/**
 * Floating button to the admin, shown on the public site only when an admin
 * is signed in. Nothing renders for visitors (or in the prerendered HTML).
 */
export function AdminShortcut() {
  const isAdmin = useIsAdmin();
  if (!isAdmin) return null;

  return (
    <Link
      href="/admin"
      aria-label="Open the admin"
      title="Open the admin"
      // Position and colours inline: they must not depend on Tailwind having
      // generated this file's classes (a stale dev stylesheet left it unstyled).
      style={{
        position: "fixed",
        right: "1.25rem",
        bottom: "1.25rem",
        zIndex: 50,
        backgroundColor: "var(--site-primary-text)",
        color: "var(--site-top-background)",
      }}
      className="flex items-center gap-2 rounded-full px-4 py-3 text-sm font-medium shadow-lg transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-text motion-safe:animate-delayed-fade print:hidden"
    >
      <LayoutDashboard className="size-4" aria-hidden />
      <span>Admin</span>
    </Link>
  );
}
