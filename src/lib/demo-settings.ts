import type { Network } from "./domain";
import type { BrandWorkspace, Invitation, ProfileCandidate, SocialAccount, TeamMember } from "./domain-settings";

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

/** Profiles the signed-in user could still connect on each network ("Vybrat profil", S03–S06). */
export function profileCandidates(network: Network): ProfileCandidate[] {
  const handles = network === "instagram" || network === "tiktok";
  return [
    {
      id: "trail",
      name: handles ? "@sever.trail" : network === "facebook" ? "Sever Trail CZ" : "Sever Outdoor Studio",
      initials: "ST",
      tone: "mint",
      detail: "Česko   /   tým Sever Trail",
    },
    { id: "sk", name: handles ? "@sever.outdoor.sk" : "Sever Outdoor SK", initials: "SK", tone: "lilac", detail: "Slovensko   /   slovenská verze" },
  ];
}

export function findCandidate(network: Network, id: string | undefined) {
  const candidates = profileCandidates(network);
  return candidates.find((c) => c.id === id) ?? candidates[0];
}

/** The profile added in "Připojit účet" (S02–S08); it joins the list as "další účet". */
export function addedAccount(network: Network, profile?: string, resultsOnly = false): SocialAccount {
  const candidate = findCandidate(network, profile);
  return {
    id: `${network}-${candidate.id}`,
    network,
    handle: candidate.name,
    access: resultsOnly ? "Pouze výsledky" : "Publikace a výsledky",
    status: "connected",
    brand: "Sever Outdoor",
    primary: false,
    profile: candidate.id,
  };
}

export function findAccount(network: string) {
  return demoAccounts.find((a) => a.network === network);
}
