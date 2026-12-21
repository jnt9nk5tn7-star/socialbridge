import { redirect } from "next/navigation";
import { loadLivePost } from "./load";
import { LIVE } from "./shared";

type Query = Record<string, string | string[] | undefined>;

/**
 * Screens only the prototype has (the single-network time picker, the time review, the demo publication
 * day): a real post continues on the page that does the same job.
 */
export async function LiveGo({ query, to, network }: { query: Query; to: "terms" | "variant" | "timeline"; network?: string }): Promise<null> {
  const { post } = await loadLivePost(query);
  const p = post!;
  if (to === "terms") redirect(LIVE.terms(p.id));
  if (to === "timeline") redirect(LIVE.timeline(p.id));
  const variant = p.variants.find((v) => v.network === network) ?? p.variants[0];
  redirect(variant ? LIVE.variant(p.id, variant.network, variant.id) : LIVE.brief(p.id));
  return null;
}
