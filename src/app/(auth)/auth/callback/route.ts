import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing point of the links Supabase sends by e-mail (password recovery,
 * confirmation link). Exchanges the one-time code for a session cookie
 * and continues to `next`, which must be a path on this site.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/plan";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/plan";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, origin));
    } catch {
      // Supabase is not configured; fall through to the error page below.
    }
  }
  // An expired or reused link: the target screens explain what to do next.
  return NextResponse.redirect(new URL(next === "/nove-heslo" ? "/nove-heslo" : "/prihlaseni", origin));
}
