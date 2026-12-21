import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Sections of the app; everything else (web, sign-in, API) stays public. */
const APP_PATHS = ["/plan", "/prispevky", "/schvalovani", "/knihovna", "/vysledky", "/nastaveni", "/prostory"];

function isAppPath(pathname: string) {
  return APP_PATHS.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

/**
 * Keeps the Supabase session fresh (its cookies are rewritten here, where Server Components
 * cannot) and sends visitors who are not signed in from the app to "Přihlášení". Pages check the
 * session again on the server; this is only the quick, optimistic gate.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || process.env.DEMO_MODE === "1") return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getClaims() verifies the token and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && isAppPath(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = "/prihlaseni";
    target.search = `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  // Skip static files, images and the API (cron and OAuth callbacks authenticate on their own).
  matcher: ["/((?!_next/static|_next/image|api/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)"],
};
