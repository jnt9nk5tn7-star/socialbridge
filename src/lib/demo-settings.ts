import type { Network } from "./domain";
import type { BrandWorkspace, Invitation, SocialAccount, TeamMember } from "./domain-settings";

/** Demo data of the settings screens (Figma N01–N14, S01–S20, P01–P08). */

export const demoBrand: BrandWorkspace = {
  name: "Sever Outdoor",
  shortName: "Sever",
  language: "Čeština",
  timezone: "Praha, SEČ",
};

export const demoTeam: TeamMember[] = [
  { id: "jakub", name: "Jakub Čech", email: "jakub@sever.example", initials: "JČ", tone: "espresso", role: "admin", networks: [], status: "active", isMe: true },
  { id: "klara", name: "Klára Veselá", email: "klara@sever.example", initials: "KV", tone: "lilac", role: "author", networks: [], status: "active" },
  { id: "michaela", name: "Michaela Nová", email: "michaela@sever.example", initials: "MN", tone: "mint", role: "publisher", networks: [], status: "active" },
  { id: "daniel", name: "Daniel Horský", email: "daniel@sever.example", initials: "DH", tone: "sand", role: "analyst", networks: ["instagram", "facebook"], status: "active" },
];

export function findMember(id: string) {
  return demoTeam.find((m) => m.id === id);
}

export const demoInvitation: Invitation = {
  name: "Eva Slámová",
  firstName: "Eva",
  firstNameAccusative: "Evu",
  email: "eva@studio.example",
  initials: "ES",
  role: "author",
  scope: "meta",
};

/** Profiles of Sever Outdoor; TikTok needs its access renewed (S09). */
export const demoAccounts: SocialAccount[] = [
  { id: "instagram", network: "instagram", handle: "@sever.outdoor", access: "Publikace a výsledky", status: "connected", brand: "Sever Outdoor", primary: true },
  { id: "facebook", network: "facebook", handle: "Sever Outdoor CZ", access: "Publikace a výsledky", status: "connected", brand: "Sever Outdoor", primary: true },
  { id: "linkedin", network: "linkedin", handle: "Sever Outdoor", access: "Publikace a výsledky", status: "connected", brand: "Sever Outdoor", primary: true },
  { id: "tiktok", network: "tiktok", handle: "@sever.outdoor", access: "Publikace a výsledky", status: "renew", brand: "Sever Outdoor", primary: true },
];

/** The profile added in "Připojit účet" (S02–S08); it joins the list as "další účet". */
export function addedAccount(network: Network): SocialAccount {
  return { id: `${network}-trail`, network, handle: "@sever.trail", access: "Publikace a výsledky", status: "connected", brand: "Sever Outdoor", primary: false };
}

export function findAccount(network: string) {
  return demoAccounts.find((a) => a.network === network);
}
