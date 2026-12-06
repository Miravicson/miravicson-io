import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { hasEnvVars } from "../utils";
import type { Database } from "./database.types";

// Routes that require a signed-in user. Everything else is public, so unknown
// URLs fall through to the not-found page instead of redirecting to login.
const PROTECTED_ROUTES = ["/protected", "/admin"];

// Routes that also require the admin role (JWT app_metadata.role = "admin",
// the same check as public.is_admin()). Signed-in non-admins get a real 404,
// so the admin area isn't advertised. This is a convenience gate: the admin
// layout and every Server Action check again, and RLS is the real guarantee.
const ADMIN_ROUTES = ["/admin"];

function matches(routes: string[], pathname: string) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // If the env vars are not set, skip proxy check. You can remove this
  // once you setup the project.
  if (!hasEnvVars) {
    return supabaseResponse;
  }

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const { pathname } = request.nextUrl;

  if (!user && matches(PROTECTED_ROUTES, pathname)) {
    // Not signed in: go to login, then come back here.
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (
    user &&
    matches(ADMIN_ROUTES, pathname) &&
    (user.app_metadata as { role?: string } | undefined)?.role !== "admin"
  ) {
    // Signed in but not an admin: render the 404 page with a 404 status.
    // Copy the refreshed session cookies onto the rewrite response.
    const notFound = NextResponse.rewrite(new URL("/404", request.url));
    for (const cookie of supabaseResponse.cookies.getAll()) {
      notFound.cookies.set(cookie);
    }
    return notFound;
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
