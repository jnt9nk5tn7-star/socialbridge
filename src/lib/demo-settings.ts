import type { Network } from "./domain";
import type { BrandWorkspace, Invitation, ProfileCandidate, SocialAccount, TeamMember, Workspace, WorkspaceMember } from "./domain-settings";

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

const me: WorkspaceMember = { name: "Jakub Čech", initials: "JČ", tone: "espresso", role: "Vlastník", status: "active" };

/** Workspaces of the signed-in user (P01). Sever Polsko appears once it has been set up (P02–P05). */
export const demoWorkspaces: Workspace[] = [
  {
    id: "sever-cesko",
    name: "Sever Česko",
    code: "CZ",
    tone: "hint",
    country: "Česko",
    city: "Praha",
    current: true,
    profiles: [
      { network: "instagram", name: "@sever.outdoor" },
      { network: "facebook", name: "Sever Outdoor CZ" },
      { network: "linkedin", name: "Sever Outdoor" },
      { network: "tiktok", name: "@sever.outdoor" },
    ],
    members: [
      me,
      { name: "Klára Veselá", initials: "KV", tone: "lilac", role: "Schvalovatel", status: "active" },
      { name: "Marek Novotný", initials: "MN", tone: "mint", role: "Autor", status: "active" },
      { name: "Dana Horáková", initials: "DH", tone: "sand", role: "Analytik", status: "active" },
    ],
  },
  {
    id: "sever-slovensko",
    name: "Sever Slovensko",
    code: "SK",
    tone: "mint",
    country: "Slovensko",
    city: "Bratislava",
    profiles: [
      { network: "instagram", name: "@sever.sk" },
      { network: "facebook", name: "Sever Slovensko" },
    ],
    members: [
      me,
      { name: "Petra Zelená", initials: "PZ", tone: "mint", role: "Správce", status: "active" },
      { name: "tomas@example.com", initials: "TN", tone: "lilac", role: "Analytik", status: "invited" },
    ],
  },
  {
    id: "atelier-lipa",
    name: "Ateliér Lipa",
    code: "AT",
    tone: "lilac",
    country: "Rakousko",
    city: "Vídeň",
    profiles: [
      { network: "instagram", name: "@lipa.at" },
      { network: "pinterest", name: "Ateliér Lipa" },
      { network: "linkedin", name: "Atelier Lipa Wien" },
    ],
    members: [me, { name: "Andrea Kovářová", initials: "AK", tone: "lilac", role: "Autor", status: "active" }],
  },
];

/** Profiles offered in "Které profily sem patří?" (P03). */
export const newWorkspaceProfiles = [
  { network: "instagram", name: "@sever.pl" },
  { network: "facebook", name: "Sever Polska" },
  { network: "linkedin", name: "Sever Polska" },
] as const satisfies readonly { network: Network; name: string }[];

/** People offered in "Koho chceš přizvat?" (P04). */
export const newWorkspacePeople = [
  { id: "anna", name: "Anna Kowalska", email: "anna@example.com", initials: "AK", tone: "lilac", role: "Schvalovatel" },
  { id: "tomas", name: "Tomáš Novák", email: "tomas@example.com", initials: "TN", tone: "mint", role: "Autor" },
] as const;

/** The workspace created in P02–P04, with the chosen name, profiles and invited people. */
export function newWorkspace(name: string, networks: readonly string[], people: readonly string[] = []): Workspace {
  return {
    id: "sever-polsko",
    name: name || "Sever Polsko",
    code: "PL",
    tone: "sand",
    country: "Polsko",
    city: "Varšava",
    profiles: newWorkspaceProfiles.filter((p) => networks.includes(p.network)).map((p) => ({ ...p })),
    members: [
      me,
      ...newWorkspacePeople
        .filter((p) => people.includes(p.id))
        .map((p): WorkspaceMember => ({ name: p.name, initials: p.initials, tone: p.tone, role: p.role, status: "invited" })),
    ],
  };
}

export function findWorkspace(id: string) {
  return demoWorkspaces.find((w) => w.id === id);
}
