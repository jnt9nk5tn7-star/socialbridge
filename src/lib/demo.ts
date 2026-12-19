import type { Network } from "./domain";

/**
 * Demo workspace from the prototype (brand "Sever"). Replaced by Supabase data
 * once accounts and workspaces exist (phase 3).
 */
export const demoWorkspace = { name: "Sever" };
export const demoUser = { name: "Jakub Čech", initials: "JČ" };

/** Accounts whose access must be renewed; the plan shows a banner for the first one. */
export const demoAccountsNeedingRenewal: Network[] = ["tiktok"];
