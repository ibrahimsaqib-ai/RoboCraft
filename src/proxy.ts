import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";

/**
 * Keeps the Supabase session fresh. Server Components can't write cookies, so
 * an expired access token is refreshed here and the new cookies are forwarded
 * to both the render (request) and the browser (response).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
        Object.entries(headers ?? {}).forEach(([key, value]) =>
          response.headers.set(key, value)
        );
      },
    },
  });

  // Triggers the token refresh (and the setAll above) when needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The landing page and the sign-in forms are for visitors. A signed-in user
  // who reaches them (Back, the logo, an old link) goes on into the app.
  const target = user ? signedInRedirect(request) : null;
  if (target) {
    const redirect = NextResponse.redirect(new URL(target, request.url));
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    for (const header of ["cache-control", "expires", "pragma"]) {
      const value = response.headers.get(header);
      if (value) redirect.headers.set(header, value);
    }
    return redirect;
  }

  return response;
}

function signedInRedirect(request: NextRequest): string | null {
  const { pathname, searchParams } = request.nextUrl;
  // Route signed-in users through /post-login, which reads their role and sends
  // admins to the dashboard and everyone else to Discover.
  if (pathname === "/") return "/post-login";
  if (pathname === "/login" || pathname === "/signup") {
    const next = safeNextPath(searchParams.get("next"), "/post-login");
    return next.startsWith("/login") || next.startsWith("/signup") ? "/post-login" : next;
  }
  return null;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon.svg|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
