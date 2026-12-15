import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sessionCookie, supabaseConfig } from "@/lib/supabase/config";

/** Admin pages that work without being signed in. */
const OPEN = ["/admin/sign-in", "/admin/forgot-password", "/admin/confirm"];

/**
 * Runs for /admin only: renews the sign-in before a page renders, and sends
 * visitors to the sign-in page. It is a convenience, not the lock: each page
 * checks the person again (lib/admin/session.ts), and the database checks
 * every read and write.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseConfig();

  const supabase = createServerClient(url, key, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  // Checks the token's signature, and renews it when it is about to run out.
  const { data } = await supabase.auth.getClaims();

  const { pathname, search } = request.nextUrl;
  if (!data && !OPEN.includes(pathname)) {
    const to = request.nextUrl.clone();
    to.pathname = "/admin/sign-in";
    to.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(to);
    // Keep whatever was set above, such as clearing a sign-in that has ended.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
