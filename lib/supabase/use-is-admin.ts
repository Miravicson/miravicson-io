"use client";

import { useEffect, useState } from "react";
import { createClient } from "./client";

/**
 * Whether the browser has a signed-in admin session (app_metadata.role =
 * "admin", the same claim public.is_admin() checks). Reads the session
 * cookie in the browser, so prerendered pages stay static, and follows
 * sign-in/sign-out (also from other tabs).
 *
 * For showing UI only: the admin itself is guarded by the proxy,
 * requireAdmin() and RLS.
 */
export function useIsAdmin(): boolean {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Without Supabase settings the site has no auth (see proxy.ts).
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) {
      return;
    }
    const supabase = createClient();
    const role = (meta: unknown) =>
      (meta as { role?: string } | undefined)?.role === "admin";
    supabase.auth
      .getSession()
      .then(({ data }) => setIsAdmin(role(data.session?.user.app_metadata)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setIsAdmin(role(session?.user.app_metadata))
    );
    return () => data.subscription.unsubscribe();
  }, []);

  return isAdmin;
}
