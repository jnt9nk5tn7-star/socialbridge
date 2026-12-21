import "server-only";
import { isDemoMode, requireSession } from "@/lib/session";
import type { LiveSetup } from "./SetupShell";

/** The signed-in owner for a real setup; undefined on the prototype's sample (DEMO_MODE). */
export async function liveSetup(): Promise<LiveSetup | undefined> {
  if (isDemoMode()) return undefined;
  const { user, workspaces } = await requireSession();
  return { owner: { name: user.name, initials: user.initials }, first: workspaces.length === 0 };
}
