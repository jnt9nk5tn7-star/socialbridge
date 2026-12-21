import { NextResponse } from "next/server";

/**
 * The admin needs no request proxy. This file exists so that Next.js, whose
 * workspace root is the repository root (outputFileTracingRoot), does not pick
 * up the app's ../src/proxy.ts and fail to resolve its dependencies.
 */
export function proxy() {
  return NextResponse.next();
}

// Matches no real route, so the proxy never runs.
export const config = { matcher: ["/__no-proxy"] };
