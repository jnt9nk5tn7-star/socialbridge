import { NextResponse, type NextRequest } from "next/server";
import { getSession, WORKSPACE_COOKIE } from "@/lib/session";

/** Switches the app to a workspace of the user and continues to ?dalsi= (the calendar by default). */
export async function GET(request: NextRequest, { params }: RouteContext<"/prostory/[id]/otevrit">) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/prihlaseni", request.url));
  const next = request.nextUrl.searchParams.get("dalsi") ?? "/plan";
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/plan";
  const response = NextResponse.redirect(new URL(target, request.url));
  if (session.workspaces.some((w) => w.id === id)) {
    response.cookies.set(WORKSPACE_COOKIE, id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: true });
  }
  return response;
}
