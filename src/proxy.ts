import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";

/**
 * Proxy (formerly middleware, Next 16.5 convention): refreshes the Supabase
 * session cookie and redirects unauthenticated /admin/* requests to
 * /admin/login (ARCHITECTURE.md §9).
 *
 * It checks SESSION PRESENCE only — the staff flag is verified by
 * requireStaff() inside every admin page and server action, because the
 * proxy (edge) cannot query the database. This is a convenience gate, never
 * the authorization layer (AGENTS.md §8).
 */

export default async function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const { pathname } = request.nextUrl;
  // Phase 3.15: match the login screen AND its sub-routes
  // (/admin/login/forgot-password) so signed-out users can reach them
  // without bouncing back to /admin/login. /reset-password lives outside
  // the /admin matcher below, so the proxy never runs for it.
  const isAdminLogin =
    pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  // Phase 12b-frontend (owner-approved, same pattern as the Phase 3.15
  // forgot-password fix): the PIN gate renders BEFORE sign-in, so it must be
  // reachable without a staff session. Without this exemption a sessionless
  // /admin/gate 307s back to /admin/login, where checkPinCookie() redirects
  // to /admin/gate — an infinite loop. It is a pre-auth screen, not an
  // admin data route; requireStaff() and the PIN cookie remain the guards
  // behind it.
  const isPinGate = pathname === "/admin/gate";

  const supabaseConfigured =
    env.NEXT_PUBLIC_SUPABASE_URL.length > 0 &&
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length > 0;

  if (!supabaseConfigured) {
    if (pathname.startsWith("/admin") && !isAdminLogin && !isPinGate) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return response;
  }

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
      // Session cookies must be httpOnly (and secure in production);
      // @supabase/ssr defaults are httpOnly:false/secure:false.
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      },
    },
  );

  // Refresh the session if expired — important: do not redirect between the
  // refresh call and getUser, or refresh tokens may be lost (Supabase SSR).
  await supabase.auth.getUser();

  if (pathname.startsWith("/admin") && !isAdminLogin && !isPinGate) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
