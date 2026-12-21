import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { brandOf, canManage, getAccountById, listAccounts, listPendingInvitations, listTeam, nextPostOn, type LiveAccount, type UpcomingPost } from "@/lib/data";
import type { Network } from "@/lib/domain";
import type { BrandWorkspace, SocialAccount, TeamMember } from "@/lib/domain-settings";
import { demoAccounts, demoBrand, demoTeam, findAccount, findMember } from "@/lib/demo-settings";
import { isDemoMode, requireWorkspace } from "@/lib/session";

/**
 * Where the settings screens read from: the prototype's sample data with DEMO_MODE=1, otherwise
 * the signed-in user's workspace. One call per request (React cache).
 */
export const settingsSource = cache(async () => {
  if (isDemoMode()) {
    return { demo: true as const, brand: demoBrand, workspaceId: "", userId: "", userName: "Jakub Čech", manager: true };
  }
  const { workspace, user } = await requireWorkspace();
  return {
    demo: false as const,
    brand: brandOf(workspace),
    workspaceId: workspace.id,
    userId: user.id,
    userName: user.name,
    manager: canManage(workspace.role),
  };
});

export async function getBrand(): Promise<BrandWorkspace> {
  return (await settingsSource()).brand;
}

export const getAccounts = cache(async (): Promise<(SocialAccount & Partial<LiveAccount>)[]> => {
  const s = await settingsSource();
  if (s.demo) return demoAccounts;
  return listAccounts(s.workspaceId, s.brand.name);
});

/** The main profile of a network (S09–S16, S20), or 404. */
export async function mainAccount(network: Network): Promise<SocialAccount & Partial<LiveAccount>> {
  const s = await settingsSource();
  const account = s.demo ? findAccount(network) : (await getAccounts()).find((a) => a.network === network && a.primary);
  if (!account) notFound();
  return account;
}

/** A profile by id (S17–S19); disconnected ones too. */
export async function accountById(id: string | undefined): Promise<LiveAccount | null> {
  const s = await settingsSource();
  if (s.demo || !id) return null;
  return getAccountById(s.workspaceId, id, s.brand.name);
}

export const getTeam = cache(async (): Promise<TeamMember[]> => {
  const s = await settingsSource();
  if (s.demo) return demoTeam;
  return listTeam(s.workspaceId, s.userId);
});

export async function memberById(id: string): Promise<TeamMember> {
  const s = await settingsSource();
  const member = s.demo ? findMember(id) : (await getTeam()).find((m) => m.id === id);
  if (!member || member.isMe || ("owner" in member && member.owner)) notFound();
  return member;
}

export async function getInvitations() {
  const s = await settingsSource();
  if (s.demo) return [];
  return listPendingInvitations(s.workspaceId);
}

/** The next post on a profile, for the renewal and pause texts; the prototype's video in the demo. */
export async function upcomingPost(account: { id: string }): Promise<UpcomingPost | null> {
  const s = await settingsSource();
  if (s.demo) return { title: "Po práci na stěnu", at: "", format: "video" };
  return nextPostOn(account.id);
}

const TIME = new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" });
const DAY = new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", weekday: "short", day: "numeric", month: "numeric" });

/** "17:30" and "Út 15. 12." of a post's time (Prague time). */
export function postTime(at: string) {
  const d = new Date(at);
  const day = DAY.format(d).replace(/^./, (c) => c.toUpperCase()).replace(/\s+/g, " ");
  return { time: TIME.format(d), day };
}

const FORMAT_NOUN: Record<string, string> = { video: "video", reel: "video", photo: "příspěvek", carousel: "karusel", story: "story", text: "příspěvek" };

/** "video „Po práci na stěnu“" */
export function postLabel(post: UpcomingPost) {
  return `${FORMAT_NOUN[post.format] ?? "příspěvek"} „${post.title}“`;
}

/** "dnes v 17:30", "Út 15. 12. v 17:30" */
export function whenText(at: string) {
  const { time, day } = postTime(at);
  const today = DAY.format(new Date()).replace(/^./, (c) => c.toUpperCase()).replace(/\s+/g, " ");
  return `${day === today ? "dnes" : day} v ${time}`;
}

/** What a renewal unblocks: "Do obnovení spojení nemůžeme vydat video „…“ dnes v 17:30." */
export function blockedText(post: UpcomingPost | null) {
  if (!post || !post.at) return post ? "Do obnovení spojení nemůžeme vydat video „Po práci na stěnu“ dnes v 17:30." : "Do obnovení spojení nemůžeme na tento profil nic vydat.";
  return `Do obnovení spojení nemůžeme vydat ${postLabel(post)} ${whenText(post.at)}.`;
}
