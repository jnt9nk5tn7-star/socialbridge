import type {
  DraftApproval,
  DraftChange,
  LibraryItem,
  Member,
  Network,
  PlannedPost,
  PostDetail,
  PostDraft,
  PostFormat,
  PostState,
  PublicationReview,
  PublishPlan,
  ReviewPost,
  TeamActivity,
} from "./domain";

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

// "Říjen 2026 (Figma 17:1530)"
const OCTOBER_2026: Row[] = [
  ["2026-10-01", "08:30", "Ráno u vody", "instagram", "published", "jezero"],
  ["2026-10-03", "16:00", "Před cestou", "linkedin", "published", "batoh"],
  ["2026-10-05", "12:15", "Série z terénu", "facebook", "published", "trek"],
  ["2026-10-07", "18:30", "Víkend na skále", "tiktok", "published", "stena"],
  ["2026-10-09", "09:00", "Proč chodíme", "instagram", "published", "trek"],
  ["2026-10-10", "08:30", "Cestou domů", "linkedin", "published", "udoli"],
  ["2026-10-12", "16:00", "Náš tým venku", "facebook", "published", "trek"],
  ["2026-10-15", "12:15", "První chyt", "tiktok", "published", "stena"],
  ["2026-10-17", "18:30", "Nad mraky", "instagram", "published", "ledovec"],
  ["2026-10-18", "09:00", "Kolem ohně", "linkedin", "published", "ohen"],
  ["2026-10-21", "08:30", "Bez signálu", "facebook", "published", "ohen"],
  ["2026-10-22", "16:00", "Uvnitř batohu", "tiktok", "published", "batoh"],
  ["2026-10-24", "12:15", "Hory zblízka", "instagram", "published", "ledovec"],
  ["2026-10-26", "18:30", "Na nalehko", "linkedin", "published", "batoh"],
  ["2026-10-28", "09:00", "Cesta údolím", "facebook", "published", "udoli"],
];

// "Listopad 2026 (Figma 17:1531)"
const NOVEMBER_2026: Row[] = [
  ["2026-11-01", "08:30", "Cesta údolím", "linkedin", "published", "udoli"],
  ["2026-11-03", "16:00", "Mezi štíty", "facebook", "published", "udoli"],
  ["2026-11-05", "12:15", "Mimo sezónu", "tiktok", "published", "jezero"],
  ["2026-11-07", "18:30", "Poslední světlo", "instagram", "published", "ledovec"],
  ["2026-11-09", "09:00", "Odraz v jezeře", "linkedin", "published", "jezero"],
  ["2026-11-10", "08:30", "Ráno u vody", "facebook", "published", "jezero"],
  ["2026-11-12", "16:00", "Před cestou", "tiktok", "published", "batoh"],
  ["2026-11-15", "12:15", "Série z terénu", "instagram", "published", "trek"],
  ["2026-11-17", "18:30", "Víkend na skále", "linkedin", "published", "stena"],
  ["2026-11-18", "09:00", "Proč chodíme", "facebook", "published", "trek"],
  ["2026-11-21", "08:30", "Cestou domů", "tiktok", "published", "udoli"],
  ["2026-11-22", "16:00", "Náš tým venku", "instagram", "published", "trek"],
  ["2026-11-24", "12:15", "První chyt", "linkedin", "published", "stena"],
  ["2026-11-26", "18:30", "Nad mraky", "facebook", "published", "ledovec"],
  ["2026-11-28", "09:00", "Kolem ohně", "tiktok", "published", "ohen"],
];

// "Leden 2027 (Figma 17:1532)"
const JANUARY_2027: Row[] = [
  ["2027-01-01", "08:30", "Proč chodíme", "tiktok", "draft", "trek"],
  ["2027-01-03", "16:00", "Cestou domů", "instagram", "scheduled", "udoli"],
  ["2027-01-05", "12:15", "Náš tým venku", "linkedin", "scheduled", "trek"],
  ["2027-01-07", "18:30", "První chyt", "facebook", "pending_approval", "stena"],
  ["2027-01-09", "09:00", "Nad mraky", "tiktok", "draft", "ledovec"],
  ["2027-01-10", "08:30", "Kolem ohně", "instagram", "scheduled", "ohen"],
  ["2027-01-12", "16:00", "Bez signálu", "linkedin", "pending_approval", "ohen"],
  ["2027-01-15", "12:15", "Uvnitř batohu", "facebook", "scheduled", "batoh"],
  ["2027-01-17", "18:30", "Hory zblízka", "tiktok", "draft", "ledovec"],
  ["2027-01-18", "09:00", "Na nalehko", "instagram", "pending_approval", "batoh"],
  ["2027-01-21", "08:30", "Cesta údolím", "linkedin", "scheduled", "udoli"],
  ["2027-01-22", "16:00", "Mezi štíty", "facebook", "scheduled", "udoli"],
  ["2027-01-24", "12:15", "Mimo sezónu", "tiktok", "draft", "jezero"],
  ["2027-01-26", "18:30", "Poslední světlo", "instagram", "scheduled", "ledovec"],
  ["2027-01-28", "09:00", "Odraz v jezeře", "linkedin", "scheduled", "jezero"],
];

// "Únor 2027 (Figma 17:1533)"
const FEBRUARY_2027: Row[] = [
  ["2027-02-01", "08:30", "Odraz v jezeře", "instagram", "draft", "jezero"],
  ["2027-02-03", "16:00", "Ráno u vody", "linkedin", "scheduled", "jezero"],
  ["2027-02-05", "12:15", "Před cestou", "facebook", "scheduled", "batoh"],
  ["2027-02-07", "18:30", "Série z terénu", "tiktok", "pending_approval", "trek"],
  ["2027-02-09", "09:00", "Víkend na skále", "instagram", "draft", "stena"],
  ["2027-02-10", "08:30", "Proč chodíme", "linkedin", "scheduled", "trek"],
  ["2027-02-12", "16:00", "Cestou domů", "facebook", "pending_approval", "udoli"],
  ["2027-02-15", "12:15", "Náš tým venku", "tiktok", "scheduled", "trek"],
  ["2027-02-17", "18:30", "První chyt", "instagram", "draft", "stena"],
  ["2027-02-18", "09:00", "Nad mraky", "linkedin", "pending_approval", "ledovec"],
  ["2027-02-21", "08:30", "Kolem ohně", "facebook", "scheduled", "ohen"],
  ["2027-02-22", "16:00", "Bez signálu", "tiktok", "scheduled", "ohen"],
  ["2027-02-24", "12:15", "Uvnitř batohu", "instagram", "draft", "batoh"],
  ["2027-02-26", "18:30", "Hory zblízka", "linkedin", "scheduled", "ledovec"],
  ["2027-02-28", "09:00", "Na nalehko", "facebook", "scheduled", "batoh"],
];

// "Březen 2027 (Figma 17:1534)"
const MARCH_2027: Row[] = [
  ["2027-03-01", "08:30", "Na nalehko", "linkedin", "draft", "batoh"],
  ["2027-03-03", "16:00", "Cesta údolím", "facebook", "scheduled", "udoli"],
  ["2027-03-05", "12:15", "Mezi štíty", "tiktok", "scheduled", "udoli"],
  ["2027-03-07", "18:30", "Mimo sezónu", "instagram", "pending_approval", "jezero"],
  ["2027-03-09", "09:00", "Poslední světlo", "linkedin", "draft", "ledovec"],
  ["2027-03-10", "08:30", "Odraz v jezeře", "facebook", "scheduled", "jezero"],
  ["2027-03-12", "16:00", "Ráno u vody", "tiktok", "pending_approval", "jezero"],
  ["2027-03-15", "12:15", "Před cestou", "instagram", "scheduled", "batoh"],
  ["2027-03-17", "18:30", "Série z terénu", "linkedin", "draft", "trek"],
  ["2027-03-18", "09:00", "Víkend na skále", "facebook", "pending_approval", "stena"],
  ["2027-03-21", "08:30", "Proč chodíme", "tiktok", "scheduled", "trek"],
  ["2027-03-22", "16:00", "Cestou domů", "instagram", "scheduled", "udoli"],
  ["2027-03-24", "12:15", "Náš tým venku", "linkedin", "draft", "trek"],
  ["2027-03-26", "18:30", "První chyt", "facebook", "scheduled", "stena"],
  ["2027-03-28", "09:00", "Nad mraky", "tiktok", "scheduled", "ledovec"],
];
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

// Formats shown in "02 / Seznam příspěvků" (Figma 4:3); other posts use the network's usual format.
const FORMAT: Record<string, PostFormat> = {
  "2026-12-14 07:30": "reel",
  "2026-12-15 09:00": "carousel",
  "2026-12-16 19:00": "reel",
  "2026-12-19 18:00": "reel",
  "2026-12-20 10:30": "carousel",
};
const DEFAULT_FORMAT: Record<Network, PostFormat> = {
  instagram: "photo",
  facebook: "photo",
  linkedin: "photo",
  tiktok: "video",
};

export const demoPosts: PlannedPost[] = [
  ...OCTOBER_2026,
  ...NOVEMBER_2026,
  ...DECEMBER_2026,
  ...JANUARY_2027,
  ...FEBRUARY_2027,
  ...MARCH_2027,
].map(([date, time, title, network, state, image], i) => ({
  id: `demo-${date}-${i}`,
  title,
  network,
  date,
  time,
  state,
  format: FORMAT[`${date} ${time}`] ?? DEFAULT_FORMAT[network],
  image: IMAGE[image],
}));

// Captions by photo; the lake one is from "Detail příspěvku / Kalendář" (Figma 17:1537).
const CAPTION: Record<keyof typeof IMAGE, string> = {
  udoli: "Údolí po ránu, kdy se mlha teprve zvedá. Kam vyrazíte o víkendu vy?",
  ohen: "Večer u ohně, kdy se plány na další den kreslí do popela.",
  batoh: "Co nosíme v batohu na celodenní túru: seznam najdete v odkazu.",
  ledovec: "Poslední světlo nad ledovcem. Za takové chvíle se vyplatí vstávat brzo.",
  stena: "První chyt je vždycky ten nejtěžší. Pak už to jde samo.",
  trek: "Hřebenovka ve dvou: méně řečí, víc výhledů.",
  jezero: "Ráno je u jezera největší klid. Které místo máš nejradši ty?",
};

const IMAGE_KEY = Object.fromEntries(Object.entries(IMAGE).map(([key, url]) => [url, key])) as Record<
  string,
  keyof typeof IMAGE
>;

/** Detail of a demo post, or undefined when the id is unknown. */
export function demoPostDetail(id: string): PostDetail | undefined {
  const post = demoPosts.find((item) => item.id === id);
  if (!post) return undefined;
  return { ...post, caption: CAPTION[IMAGE_KEY[post.image]], account: "Sever Outdoor", location: "Praha" };
}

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

function postHref(date: string, time: string) {
  const post = demoPosts.find((item) => item.date === date && item.time === time);
  return post ? `/prispevky/${post.id}` : "/plan";
}

/** "06 / Knihovna" (Figma 4:7), in the order of the cards. */
export const demoLibrary: LibraryItem[] = [
  {
    id: "noc-pod-hvezdami",
    title: "Noc pod hvězdami",
    meta: ["Reel a fotka", "Zimní výpravy"],
    state: "draft",
    media: { kind: "night", src: IMAGE.ledovec },
    href: "/prispevky/novy?koncept=noc-pod-hvezdami",
  },
  {
    id: "cesta-k-jezeru",
    title: "Cesta k jezeru",
    meta: ["Instagram", "Reel"],
    state: "draft",
    media: { kind: "photo", src: IMAGE.jezero },
    href: postHref("2026-12-19", "18:00"),
  },
  {
    id: "co-sbalit-na-trek",
    title: "Co sbalit na trek",
    meta: ["Instagram", "Reel"],
    state: "pending_approval",
    media: { kind: "photo", src: IMAGE.trek },
    href: postHref("2026-12-16", "19:00"),
  },
  {
    id: "rano-na-hrebeni",
    title: "Ráno na hřebeni",
    meta: ["Instagram", "Reel"],
    state: "published",
    media: { kind: "photo", src: IMAGE.trek },
    href: postHref("2026-12-10", "07:30"),
  },
  {
    id: "jezero-pred-zimou",
    title: "Jezero před zimou",
    meta: ["Instagram", "Karusel"],
    state: "published",
    media: { kind: "photo", src: IMAGE.jezero },
    href: postHref("2026-12-15", "09:00"),
  },
  {
    id: "z-deniku-vyprav",
    title: "Z deníku výprav",
    meta: ["LinkedIn", "Fotka"],
    state: "scheduled",
    media: { kind: "tile", lines: ["DENÍK", "VÝPRAV"], icon: "mountain" },
    href: postHref("2026-12-16", "08:45"),
  },
  {
    id: "vychod-nad-ledovcem",
    title: "Východ nad ledovcem",
    meta: ["Instagram", "Reel"],
    state: "published",
    media: { kind: "photo", src: IMAGE.ledovec },
    href: postHref("2026-12-14", "07:30"),
  },
  {
    id: "vecer-u-ohne",
    title: "Večer u ohně",
    meta: ["Instagram", "Fotka"],
    state: "scheduled",
    media: { kind: "photo", src: IMAGE.ohen },
    href: postHref("2026-12-17", "16:00"),
  },
];

/** "Noc pod hvězdami": the brief and its two variants from the editor screens 07–09, 18, 48 and 49. */
export const demoDraft: PostDraft = {
  id: "noc-pod-hvezdami",
  title: "Noc pod hvězdami",
  campaign: "Zimní výpravy",
  brand: "Sever Outdoor",
  author: "Klára Veselá",
  authorGenitive: "Kláry Veselé",
  approver: "Jakub Čech",
  date: "2026-12-18",
  brief: "Na Instagramu pozveme lidi na noční výpravu. Na LinkedInu ukážeme, jak vznikaly fotografie pro zimní kampaň.",
  media: { kind: "night", src: IMAGE.ledovec },
  profile: {
    instagram: { name: "sever.outdoor", detail: "Česká republika" },
    linkedin: { name: "Sever Outdoor", detail: "Outdoorové vybavení" },
  },
  variants: [
    {
      network: "instagram",
      format: "reel",
      ratio: "9∶16",
      time: "18:30",
      text: "Kdy jsi naposledy viděl Mléčnou dráhu? Vyraz za tmy nad hranici lesa. Ulož si tip na příští jasnou noc.",
      textOptions: [
        {
          id: "otazka",
          title: "Otázka pro publikum",
          action: "Použít otázku",
          text: "Kdy jsi naposledy viděl Mléčnou dráhu? Vyraz za tmy nad hranici lesa. Ulož si tip na příští jasnou noc.",
          note: "Úvodní otázka má čtenáře vtáhnout do příběhu. Druhá věta navrhuje, kam vyrazit.",
        },
        {
          id: "tip",
          title: "Praktický tip",
          action: "Použít praktický tip",
          text: "Vydej se na místa, kde je ještě skutečná tma. Přibal čelovku a teplou vrstvu. Ulož si tenhle tip na příští jasnou noc.",
          note: "Text nabízí konkrétní radu, co si s sebou vzít. Výzva k uložení zůstává na konci.",
        },
      ],
      file: { name: "sever-noc-reel.mp4", size: "1 080 × 1 920 px", type: "MP4" },
      duration: "0:18",
    },
    {
      network: "linkedin",
      format: "photo",
      ratio: "4∶5",
      time: "08:15",
      text: "Naše nová série Noc pod hvězdami začala jedinou otázkou. Kam ještě nedosáhne světlo z města? Podívejte se do zákulisí nočního focení v horách.",
      file: { name: "sever-noc-foto.jpg", size: "1 080 × 1 350 px", type: "JPG" },
    },
  ],
};

/** "Inspirace z výsledků" next to a new post's brief (07): a published post worth repeating. */
export const demoInspiration = {
  title: "Ráno na hřebeni",
  text: "Na 100 zasažených účtů připadlo 5 uložení. Zkus stejnou výzvu v novém příspěvku.",
};

/**
 * Publication plan of "Noc pod hvězdami" (O01–O05, 41, 42): Jakub decides by Thursday 15:00,
 * and each network has its advised hour from the profile's Friday posts of the last 180 days.
 */
export const demoPublishPlan: PublishPlan = {
  approverRole: "Schvalovatel značky Sever",
  decideBy: { date: "2026-12-17", time: "15:00" },
  advice: {
    instagram: {
      time: "19:00",
      metric: "uložení",
      reason: "Večerní Reels si lidé častěji ukládali. To odpovídá cíli této výpravy.",
      hours: [
        { hour: "17:00", value: 2.6, count: 3 },
        { hour: "18:00", value: 3.4, count: 4 },
        { hour: "19:00", value: 4.2, count: 7 },
        { hour: "20:00", value: 3.6, count: 4 },
      ],
      scale: { compact: 17.14, full: 44 },
      slots: ["16:00", "17:30", "18:30", "19:00", "20:15", "21:00"],
      basis: "18 podobných Reels",
      compared: "18 organických Reels ze stejného instagramového profilu, vydaných v pátek za posledních 180 dní.",
      method: "Počet uložení dělíme dosahem konkrétního Reelu. Výsledek násobíme stem a porovnáme mediány.",
    },
    linkedin: {
      time: "09:00",
      metric: "prokliku",
      reason: "Fotky vydané po deváté přivedly nejvíc kliknutí na 100 zobrazení.",
      hours: [
        { hour: "08:00", value: 2.5, count: 4 },
        { hour: "09:00", value: 3.1, count: 6 },
        { hour: "10:00", value: 2.1, count: 3 },
        { hour: "11:00", value: 1.8, count: 2 },
      ],
      scale: { compact: 21.6, full: 55.2 },
      slots: ["07:30", "08:15", "09:00", "10:30", "11:30", "13:00"],
      basis: "15 podobných příspěvků",
      compared: "15 organických příspěvků s fotografií ze stejné stránky na LinkedInu, vydaných v pátek za 180 dní.",
      method: "Počet kliknutí na odkaz dělíme počtem zobrazení příspěvku. Výsledek násobíme stem a porovnáme mediány.",
    },
  },
  brief: { date: "2026-12-15", attachments: "1 fotka a 1 video" },
  content: { date: "2026-12-15" },
  results: { analyst: "Daniel Horský", metrics: "prokliky a uložení" },
};

/** "Záznam změn" of the draft (O11), newest first. */
export const demoDraftHistory: DraftChange[] = [
  {
    date: null,
    title: "Aktuální stav",
    text: "Oba termíny a poslední verze obsahu jsou na časové ose.",
    link: { label: "Celá osa", to: "timeline" },
  },
  {
    date: "2026-12-15",
    title: "Dvě varianty textu",
    text: "Klára připravila otázku a praktický tip pro instagramový Reel.",
    link: { label: "Porovnat texty", to: "texts" },
  },
  {
    date: "2026-12-15",
    title: "Doplněné podklady",
    text: "Klára přiřadila fotografii k LinkedInu a vertikální video k Instagramu.",
    link: { label: "Zadání", to: "brief" },
  },
  {
    date: "2026-12-14",
    title: "Nový námět",
    text: "Klára založila příspěvek podle výsledku Reelu Ráno na hřebeni.",
    link: { label: "Otevřít výsledek", to: "result" },
  },
];

// People of the approval screens (10–17, 26, 27, 53–55).
const KLARA: Member = {
  name: "Klára Veselá",
  initials: "KV",
  feminine: true,
  tone: "lilac",
  firstName: "Klára",
  firstNameGenitive: "Kláry",
  firstNameDative: "Kláře",
  nameAccusative: "Kláru Veselou",
};

const JAKUB: Member = {
  name: "Jakub Čech",
  initials: "JČ",
  role: "Vedoucí marketingu",
  feminine: false,
  tone: "espresso",
  firstName: "Jakub",
  firstNameGenitive: "Jakuba",
  firstNameDative: "Jakubovi",
  nameAccusative: "Jakuba Čecha",
};

const MICHAELA: Member = {
  name: "Michaela Nová",
  initials: "MN",
  feminine: true,
  tone: "mint",
  firstName: "Michaela",
  firstNameGenitive: "Michaely",
  firstNameDative: "Michaele",
  nameAccusative: "Michaelu Novou",
};

/** Posts in "13 / Schvalování" (Figma 4:14), in the order of the queue. */
export const demoReviewPosts: ReviewPost[] = [
  {
    id: "co-sbalit-na-trek",
    title: "Co sbalit na trek",
    network: "instagram",
    format: "reel",
    formatName: "Instagram Reel",
    profile: "sever.outdoor",
    date: "2026-12-16",
    time: "19:00",
    manual: false,
    owner: KLARA,
    approver: JAKUB,
    decideBy: { date: "2026-12-15", time: "16:00" },
    media: { kind: "photo", src: IMAGE.trek },
    caption: "Tři věci, které se vyplatí vzít i na krátký trek. Poslední ti zachrání večer.",
    duration: "0:18",
    note: { author: KLARA, text: "Na konci videa ukazujeme čelovku. Můžeme krátkou verzi poslat ven už ve středu?" },
    returnComment: {
      author: JAKUB,
      text: "Kláro, prosím doplň do popisku seznam všech tří věcí. Lidé si tak můžou příspěvek uložit jako praktický seznam na cestu.",
    },
  },
  {
    id: "pohled-od-jezera",
    title: "Pohled od jezera",
    network: "instagram",
    format: "story",
    formatName: "Instagram Stories",
    profile: "sever.outdoor",
    date: "2026-12-15",
    time: "10:00",
    manual: true,
    owner: MICHAELA,
    approver: JAKUB,
    media: { kind: "photo", src: IMAGE.jezero },
    story: { title: "Pohled od jezera", question: "Kde tě zastihla první zima?" },
    note: { author: MICHAELA, text: "Příběh jsem doplnila o anketu přímo na Instagramu. Je na profilu od 10:02." },
  },
];

/** "Aktivita týmu" next to the queue, newest first. */
export const demoTeamActivity: TeamActivity[] = [
  { who: KLARA, text: "Klára poslala ke schválení", post: "Co sbalit na trek", at: "2026-12-15T11:24" },
  { who: MICHAELA, text: "Michaela dostala připomínku", post: "Pohled od jezera", at: "2026-12-15T10:00" },
  { who: JAKUB, text: "Jakub schválil příspěvek", post: "Z deníku výprav", at: "2026-12-14T15:12" },
];

/** Approval of the "Noc pod hvězdami" draft (10–12, 53–55). */
export const demoDraftApproval: DraftApproval = {
  approver: JAKUB,
  author: KLARA,
  note: "Prosím o kontrolu obou textů. Na Instagramu chci otestovat výzvu k uložení a na LinkedInu ukázat zákulisí.",
  returned: {
    network: "instagram",
    comment: "Kláro, přidej prosím konkrétní tip, jak vybrat místo pro pozorování oblohy. Výzvu k uložení nech na konci.",
  },
  revision: {
    version: 2,
    text: "Chceš vidět Mléčnou dráhu? Najdi místo za městem, kde tě neruší světla. Ulož si náš tip a vrať se k němu před příští jasnou nocí.",
  },
};

/** "O08 / Výsledek po 72 hodinách": the modelled results of the two variants of "Noc pod hvězdami". */
export const demoPublicationReview: PublicationReview = {
  results: [
    { network: "linkedin", metric: "clicks", count: 420, base: 14000, median: { label: "Medián v 9 h", rate: 3.1 } },
    { network: "instagram", metric: "saves", count: 1380, base: 30000, median: { label: "Medián 6 Reels", rate: 3.2 } },
  ],
  nextTest:
    "Míra uložení je o 1,4 procentního bodu nad mediánem šesti starších Reels. Z jednoho příspěvku nelze určit, jestli pomohl čas nebo výzva k uložení.",
};
