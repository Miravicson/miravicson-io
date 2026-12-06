import type { Metadata } from "next";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminPageLoading } from "@/components/admin/page-loading";
import { LogoutButton } from "@/components/logout-button";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

/**
 * The static shell (header + nav) prerenders; the admin check and the page
 * stream in behind the Suspense boundary, because reading the session is a
 * request-time read under Cache Components.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-screen max-w-5xl py-8 text-foreground">
      <header className="mb-8 flex items-center justify-between gap-4 border-b pb-4">
        <Link href="/admin" className="text-lg font-semibold">
          Site admin
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/" className="underline underline-offset-4">
            View site
          </Link>
          <LogoutButton />
        </div>
      </header>
      <div className="grid gap-8 md:grid-cols-[12rem_1fr]">
        <AdminNav />
        <main className="min-w-0">
          <Suspense fallback={<AdminPageLoading />}>
            <AdminGate>{children}</AdminGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
