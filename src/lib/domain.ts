export const NETWORKS = ["instagram", "facebook", "linkedin", "tiktok"] as const;
export type Network = (typeof NETWORKS)[number];

export const NETWORK_LABEL: Record<Network, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
};

/** Post states from the prototype ("Stav / …"). */
export const POST_STATES = [
  "published",
  "scheduled",
  "pending_approval",
  "draft",
  "changes_requested",
  "awaiting_confirmation",
] as const;
export type PostState = (typeof POST_STATES)[number];

export const POST_STATE_LABEL: Record<PostState, string> = {
  published: "Vydáno",
  scheduled: "V plánu",
  pending_approval: "Ke schválení",
  draft: "Koncept",
  changes_requested: "K úpravě",
  awaiting_confirmation: "Čeká na potvrzení",
};
