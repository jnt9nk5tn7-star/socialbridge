import type { BrandWorkspace, Invitation, TeamMember } from "./domain-settings";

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
