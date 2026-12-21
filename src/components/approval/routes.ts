export { REQUEST, SCHEDULED } from "@/components/editor/routes";

/** "13 / Schvalování": the queue of decisions. */
export const QUEUE = "/schvalovani";

/**
 * Steps of a decision after the review page (/schvalovani/[id]): returning a post with a
 * comment, the result of each decision, and deciding network by network.
 */
export const REVIEW_STEPS = [
  "vratit",
  "vraceno",
  "schvaleno",
  "potvrzeno",
  "po-sitich",
  "po-sitich/castecne",
  "po-sitich/nova-verze",
] as const;

export type ReviewStep = (typeof REVIEW_STEPS)[number];

export function reviewHref(id: string, step?: ReviewStep) {
  return step ? `${QUEUE}/${id}/${step}` : `${QUEUE}/${id}`;
}
