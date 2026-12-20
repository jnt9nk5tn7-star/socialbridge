"use server";

import { revalidatePath } from "next/cache";
import { confirmManualPublication, decideByNetwork } from "@/lib/data";

type Result = { error?: string };

/** Approves or returns each network of a post; one returned network returns the post. */
export async function decideAction(input: {
  postId: string;
  decisions: { variantId: string; decision: "approved" | "changes_requested"; comment?: string }[];
}): Promise<Result> {
  if (input.decisions.some((d) => d.decision === "changes_requested" && !d.comment?.trim())) {
    return { error: "Napiš autorovi, co má upravit." };
  }
  try {
    await decideByNetwork(input.postId, input.decisions);
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "";
    if (/cannot approve|42501|not allowed/i.test(message)) return { error: "Tento příspěvek nemůžeš schválit. Schvaluje vybraný schvalovatel, vlastník nebo správce." };
    return { error: "Rozhodnutí se nepodařilo uložit. Zkus to prosím znovu." };
  }
  revalidatePath("/schvalovani");
  return {};
}

/** "Potvrdit vydání" of a network published by hand. */
export async function confirmManualAction(input: { publicationId: string; permalink: string }): Promise<Result> {
  try {
    await confirmManualPublication(input.publicationId, input.permalink.trim() || undefined);
  } catch (e) {
    console.error(e);
    return { error: "Vydání se nepodařilo potvrdit. Zkus to prosím znovu." };
  }
  revalidatePath("/schvalovani");
  return {};
}
