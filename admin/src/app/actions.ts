"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { currentAdmin } from "@/lib/auth";
import { adoptWorkspace } from "@/lib/control/instances";
import { getDb } from "@/lib/db/postgres";
import { env } from "@/lib/env";
import { uuid } from "@/lib/http";

export async function signOut() {
  const e = env();
  const store = await cookies();
  const client = createServerClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) store.set(name, value, options);
      },
    },
  });
  await client.auth.signOut();
  redirect("/prihlaseni");
}

/** Registers an app-created workspace as a shared instance. Owner only. */
export async function adopt(formData: FormData) {
  const session = await currentAdmin("owner");
  if (session.state !== "ok") redirect("/prihlaseni");
  const id = uuid.parse(formData.get("workspace_id"));
  await adoptWorkspace(getDb(), session.admin, id);
  revalidatePath("/");
}
