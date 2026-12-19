import { notFound } from "next/navigation";
import { readDraftState } from "@/components/editor/routes";
import { demoDraft } from "@/lib/demo";

type Query = Record<string, string | string[] | undefined>;

/** The draft's variant for a network segment ("instagram", "linkedin"), or a 404. */
export function draftVariant(sit: string) {
  const variant = demoDraft.variants.find((item) => item.network === sit);
  if (!variant) notFound();
  return { draft: demoDraft, variant };
}

/** The caption picked in "Upravit text" (?text=) and the chosen times (?instagram=19:00). */
export function draftState(query: Query) {
  return readDraftState(demoDraft, query);
}

export function variantParams() {
  return demoDraft.variants.map((variant) => ({ sit: variant.network }));
}
