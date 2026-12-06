import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * The admin check for pages and Server Actions. It mirrors public.is_admin()
 * (JWT app_metadata.role = "admin"). The proxy already gates /admin, but
 * every entry point checks again, and RLS is the real guarantee.
 */
async function adminClaims() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const role = (claims?.app_metadata as { role?: string } | undefined)?.role;
  return { supabase, claims, isAdmin: role === "admin" };
}

/** For pages and layouts: renders the 404 page for anyone but the admin. */
export async function requireAdmin() {
  const { supabase, claims, isAdmin } = await adminClaims();
  if (!isAdmin) notFound();
  return { supabase, email: (claims?.email as string | undefined) ?? "" };
}

/** For Server Actions: throws instead of rendering, so callers can't skip it. */
export async function adminClient() {
  const { supabase, isAdmin } = await adminClaims();
  if (!isAdmin) throw new Error("Not authorized.");
  return supabase;
}
