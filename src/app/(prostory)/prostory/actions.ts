"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createWorkspace } from "@/lib/data/workspaces";
import { getSession, WORKSPACE_COOKIE } from "@/lib/session";

const YEAR = 60 * 60 * 24 * 365;

async function remember(workspaceId: string) {
  (await cookies()).set(WORKSPACE_COOKIE, workspaceId, { path: "/", maxAge: YEAR, sameSite: "lax", httpOnly: true, secure: true });
}

/**
 * "Dokončit nastavení" (P04): saves the workspace and opens its calendar, or the profile connection
 * when networks were picked in step 2 (they are connected there, by signing in to each network).
 */
export async function finishWorkspaceSetup(input: { name: string; countryCode: string; networks?: string[] }): Promise<{ error: string } | void> {
  const session = await getSession();
  if (!session) redirect("/prihlaseni");
  const name = input.name.trim();
  if (!name) return { error: "Zadej název prostoru." };
  if (name.length > 80) return { error: "Název může mít nejvýš 80 znaků." };
  try {
    const id = await createWorkspace({ name, countryCode: input.countryCode, userId: session.user.id });
    await remember(id);
  } catch (e) {
    console.error(e);
    return { error: "Prostor se nepodařilo uložit. Zkus to prosím znovu." };
  }
  redirect(input.networks?.length ? "/nastaveni/site/pripojit" : "/plan");
}
