import { notFound } from "next/navigation";
import { demoDraft } from "@/lib/demo";

/** The draft's variant for a network segment ("instagram", "linkedin"), or a 404. */
export function draftVariant(sit: string) {
  const variant = demoDraft.variants.find((item) => item.network === sit);
  if (!variant) notFound();
  return { draft: demoDraft, variant };
}

/** `?text=` carries the caption picked in "Upravit text". */
export function chosenText(searchParams: Record<string, string | string[] | undefined>) {
  const text = searchParams.text;
  return typeof text === "string" ? text : undefined;
}

export function variantParams() {
  return demoDraft.variants.map((variant) => ({ sit: variant.network }));
}
