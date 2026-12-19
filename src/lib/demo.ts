import type { Network, PlannedPost, PostState } from "./domain";

/**
 * Demo workspace from the prototype (brand "Sever"). Replaced by Supabase data
 * once accounts and workspaces exist (phase 3).
 */
export const demoWorkspace = { name: "Sever" };
export const demoUser = { name: "Jakub Čech", initials: "JČ" };

/** Accounts whose access must be renewed; the plan shows a banner for the first one. */
export const demoAccountsNeedingRenewal: Network[] = ["tiktok"];

/**
 * The prototype's "today". While the plan runs on demo data it uses this date,
 * so the screens match the Figma frames; real workspaces use the current date.
 */
export const demoToday = "2026-12-15";

const IMAGE = {
  udoli: "/demo/udoli.png",
  ohen: "/demo/ohen.png",
  batoh: "/demo/batoh.png",
  ledovec: "/demo/ledovec.png",
  stena: "/demo/stena.png",
  trek: "/demo/trek.png",
  jezero: "/demo/jezero.png",
} as const;

type Row = [date: string, time: string, title: string, network: Network, state: PostState, image: keyof typeof IMAGE];

// "Prosinec 2026 • měsíční kalendář" (Figma 4:2), in the order the cards appear.
const DECEMBER_2026: Row[] = [
  ["2026-12-01", "08:30", "První sníh", "facebook", "published", "udoli"],
  ["2026-12-02", "16:00", "Bez signálu", "tiktok", "published", "ohen"],
  ["2026-12-04", "12:15", "Uvnitř batohu", "instagram", "published", "batoh"],
  ["2026-12-05", "18:30", "Hory zblízka", "linkedin", "published", "ledovec"],
  ["2026-12-07", "08:15", "Podzim v údolí", "instagram", "published", "udoli"],
  ["2026-12-09", "06:30", "Cesta na stěnu", "instagram", "published", "stena"],
  ["2026-12-10", "07:30", "Ráno na hřebeni", "instagram", "published", "trek"],
  ["2026-12-14", "07:30", "Nad ledovcem", "instagram", "published", "ledovec"],
  ["2026-12-14", "14:00", "Batoh na den", "facebook", "published", "batoh"],
  ["2026-12-15", "09:00", "Jezero před zimou", "instagram", "published", "jezero"],
  ["2026-12-15", "17:30", "Na stěnu", "tiktok", "scheduled", "stena"],
  ["2026-12-16", "08:45", "Z deníku výprav", "linkedin", "scheduled", "udoli"],
  ["2026-12-16", "19:00", "Co sbalit na trek", "instagram", "pending_approval", "trek"],
  ["2026-12-17", "16:00", "Večer u ohně", "instagram", "scheduled", "ohen"],
  ["2026-12-19", "10:00", "Zimní výbava", "facebook", "scheduled", "batoh"],
  ["2026-12-19", "18:00", "Cesta k jezeru", "instagram", "draft", "jezero"],
  ["2026-12-20", "10:30", "Víkend v údolí", "instagram", "scheduled", "udoli"],
  ["2026-12-21", "09:00", "Na nalehko", "facebook", "draft", "batoh"],
  ["2026-12-23", "08:30", "Cesta údolím", "tiktok", "scheduled", "udoli"],
  ["2026-12-24", "16:00", "Mezi štíty", "instagram", "pending_approval", "trek"],
  ["2026-12-27", "12:15", "Mimo sezónu", "linkedin", "scheduled", "jezero"],
  ["2026-12-29", "18:30", "Poslední světlo", "facebook", "draft", "ledovec"],
  ["2026-12-31", "09:00", "Rok u ohně", "tiktok", "pending_approval", "ohen"],
];

export const demoPosts: PlannedPost[] = DECEMBER_2026.map(([date, time, title, network, state, image], i) => ({
  id: `demo-${date}-${i}`,
  title,
  network,
  date,
  time,
  state,
  image: IMAGE[image],
}));

/** Campaign theme of a month ("Témata kvartálu"). */
export type MonthTheme = { year: number; month: number; title: string; image: string };

export const demoThemes: MonthTheme[] = [
  { year: 2026, month: 9, title: "Barvy podzimu", image: IMAGE.udoli },
  { year: 2026, month: 10, title: "Co zabalit", image: IMAGE.batoh },
  { year: 2026, month: 11, title: "Zimní výpravy", image: IMAGE.trek },
  { year: 2027, month: 0, title: "Zimní výpravy", image: IMAGE.ledovec },
  { year: 2027, month: 1, title: "Na stěnu", image: IMAGE.stena },
  { year: 2027, month: 2, title: "Jaro u vody", image: IMAGE.jezero },
];
