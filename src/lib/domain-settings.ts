import type { Network } from "./domain";

/** Colour pair of an initials circle or an icon tile (background + text). */
export type Tone = "espresso" | "lilac" | "mint" | "sand" | "hint";

export const ROLES = ["admin", "author", "publisher", "analyst", "approver"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Správce",
  author: "Autor",
  publisher: "Publikující",
  analyst: "Analytik",
  approver: "Schvalovatel",
};

export type MemberStatus = "active" | "paused";

/** A person in the brand's team ("N02 / Uživatelé"). */
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  initials: string;
  tone: Tone;
  role: Role;
  /** Profiles the role applies to; empty = all profiles. */
  networks: Network[];
  status: MemberStatus;
  /** The signed-in user: no "Upravit", only "Moje upozornění". */
  isMe?: boolean;
};

/** "Sever Outdoor / Čeština / Praha, SEČ" */
export type BrandWorkspace = {
  name: string;
  shortName: string;
  language: string;
  timezone: string;
};

/** What a role lets a person do ("Připravuje příspěvky a posílá je k posouzení."). */
export const ROLE_SUMMARY: Record<Role, string> = {
  admin: "Spravuje uživatele, připojené profily a nastavení značky.",
  author: "Připravuje příspěvky a posílá je k posouzení. Samostatně nic nevydá.",
  analyst: "Vidí statistiky a reporty. Nemění obsah ani termíny publikace.",
  approver: "Posuzuje příspěvky a rozhoduje o schválení každé varianty.",
  publisher: "Připravuje obsah a plánuje vydání schválených příspěvků.",
};

/** The profile choices of an invitation ("Všechny profily", "Instagram a Facebook", "LinkedIn"). */
export const INVITE_SCOPES = { vse: [], meta: ["instagram", "facebook"], linkedin: ["linkedin"] } as const satisfies Record<
  string,
  readonly Network[]
>;
export type InviteScope = keyof typeof INVITE_SCOPES;

/** A pending invitation ("Eva Slámová", the prototype's model address). */
export type Invitation = {
  name: string;
  firstName: string;
  /** "přidat Evu" */
  firstNameAccusative: string;
  email: string;
  initials: string;
  role: Role;
  scope: InviteScope;
};

/** State of a connected profile ("Sítě a účty"): renewal and pause stop publishing on it. */
export type AccountStatus = "connected" | "renew" | "paused";

/** A social profile connected to the brand ("S01 / Sítě a účty"). */
export type SocialAccount = {
  id: string;
  network: Network;
  /** "@sever.outdoor" or the page name. */
  handle: string;
  /** "Publikace a výsledky" */
  access: string;
  status: AccountStatus;
  brand: string;
  /** The first profile of its network; others are "další účet" managed in S17. */
  primary: boolean;
  /** For "další účet": the candidate it was connected from (?profil=). */
  profile?: string;
};

/** A profile offered in "Vybrat profil" (S03–S06) that the brand can still connect. */
export type ProfileCandidate = {
  /** "trail" or "sk": carried through the flow as ?profil=. */
  id: string;
  name: string;
  initials: string;
  tone: Tone;
  /** "Česko   /   tým Sever Trail" */
  detail: string;
};

/** A profile shown in a workspace: one of the four networks, or Pinterest (shown as a "P" tile). */
export type WorkspaceNetwork = Network | "pinterest";

export type WorkspaceProfile = { network: WorkspaceNetwork; name: string };

export type WorkspaceMemberStatus = "active" | "invited";

/** Someone with access to a workspace ("Lidé a role" in P05–P07). */
export type WorkspaceMember = {
  name: string;
  initials: string;
  tone: Tone;
  role: string;
  status: WorkspaceMemberStatus;
};

/** A client or market under one account ("P01 / Pracovní prostory"). */
export type Workspace = {
  id: string;
  name: string;
  code: string;
  tone: Tone;
  country: string;
  city: string;
  profiles: WorkspaceProfile[];
  members: WorkspaceMember[];
  /** The workspace the app is in now: opens the calendar instead of the detail. */
  current?: boolean;
  /** "Moje role" ("Vlastník" when not given, as in the prototype). */
  myRole?: string;
};
