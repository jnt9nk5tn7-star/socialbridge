import { BRAND_RESULTS, RESULTS, resultPostHref, withPeriod } from "@/components/results/routes";
import { demoAccountsNeedingRenewal, demoToday } from "./demo";
import type { PostDetail } from "./domain";
import type {
  BrandNetworkRow,
  BrandResults,
  ChartMetric,
  NetworkReport,
  NetworkResults,
  PlanResultsSummary,
  PostRecord,
  PostResult,
  RankedPost,
  ResultChart,
  ResultPeriod,
} from "./domain-results";

/**
 * Demo results of "Sever Outdoor" from the prototype (Figma 4:20–4:41, 9:575, 10:1139–10:1142).
 * The selected period ends on 11. 12. 2026; the backend thread replaces these with the
 * connectors' metrics mapped to the same shapes.
 */

const IMAGE = {
  trek: "/demo/trek.png",
  udoli: "/demo/udoli.png",
  stena: "/demo/stena.png",
  ledovec: "/demo/ledovec.png",
  batoh: "/demo/batoh.png",
  jezero: "/demo/jezero.png",
  ohen: "/demo/ohen.png",
} as const;

/** "Vybrané Reels" (19, 20, 28, 43): best save rate in the first 72 hours. */
export const demoTopReels: RankedPost[] = [
  {
    id: "rano-na-hrebeni",
    title: "Ráno na hřebeni",
    image: IMAGE.trek,
    published: "10. 12. v 7:30",
    reach: "32 480",
    saves: "1 624",
    rate: "5,0 %",
    share: 1,
    href: resultPostHref("rano-na-hrebeni"),
  },
  {
    id: "podzim-v-udoli",
    title: "Podzim v údolí",
    image: IMAGE.udoli,
    published: "7. 12. v 8:15",
    reach: "26 200",
    saves: "1 048",
    rate: "4,0 %",
    share: 0.8,
    href: resultPostHref("podzim-v-udoli"),
  },
  {
    id: "prvni-cesta-na-stenu",
    title: "První cesta na stěnu",
    image: IMAGE.stena,
    published: "9. 12. v 6:30",
    reach: "21 600",
    saves: "648",
    rate: "3,0 %",
    share: 0.6,
    href: resultPostHref("prvni-cesta-na-stenu"),
  },
];

const WEEKS = ["14.–20. 11.", "21.–27. 11.", "28. 11. – 4. 12.", "5.–11. 12."];
const DAYS = ["5. 12.", "6. 12.", "7. 12.", "8. 12.", "9. 12.", "10. 12.", "11. 12."];

function weekly(values: [number, number][]) {
  return WEEKS.map((label, i) => ({ label, current: values[i][0], previous: values[i][1] }));
}

function daily(values: [number | undefined, number | undefined][]) {
  return DAYS.map((label, i) => ({ label, current: values[i][0], previous: values[i][1] }));
}

const CHARTS: Record<ResultPeriod, Record<ChartMetric, ResultChart>> = {
  "28": {
    dosah: {
      title: "Součet dosahů po týdnech",
      ticks: ["0", "25 tis.", "50 tis.", "75 tis.", "100 tis."],
      max: 100_000,
      buckets: weekly([
        [57_200, 48_200],
        [65_800, 59_600],
        [72_360, 64_610],
        [94_280, 72_000],
      ]),
    },
    ulozeni: {
      title: "Uložení po týdnech",
      ticks: ["0", "1000", "2000", "3000", "4000"],
      max: 4000,
      buckets: weekly([
        [1700, 1890],
        [2054, 1850],
        [2250, 2330],
        [3670, 2230],
      ]),
    },
  },
  "7": {
    dosah: {
      title: "Součet dosahů po dnech",
      ticks: ["0", "10 tis.", "20 tis.", "30 tis.", "40 tis."],
      max: 40_000,
      buckets: daily([
        [undefined, 15_800],
        [undefined, undefined],
        [26_200, 18_820],
        [undefined, undefined],
        [21_600, 21_540],
        [32_480, undefined],
        [14_000, 16_200],
      ]),
    },
    ulozeni: {
      title: "Uložení po dnech",
      ticks: ["0", "500", "1000", "1500", "2000"],
      max: 2000,
      buckets: daily([
        [undefined, 473],
        [undefined, undefined],
        [1048, 585],
        [undefined, undefined],
        [648, 642],
        [1624, undefined],
        [350, 550],
      ]),
    },
  },
};

const TIP = {
  title: "Ráno na hřebeni",
  text: "Míra uložení 5,0 % je o 1,8 procentního bodu nad mediánem šesti srovnatelných Reels.",
  href: resultPostHref("rano-na-hrebeni"),
};

/** "19 / Výsledky" (28 dní) and "28 / Posledních 7 dní" for Instagram. */
export const demoNetworkResults: Record<ResultPeriod, NetworkResults> = {
  "28": {
    network: "instagram",
    period: "28",
    range: "14. 11. – 11. 12. 2026",
    coverage: "18 z 19 příspěvků s daty",
    metrics: [
      { label: "Součet dosahů", value: "289 640", delta: { text: "+18,5 %", trend: "up" }, chart: "dosah" },
      { label: "Uložení", value: "9 674", delta: { text: "+16,6 %", trend: "up" }, chart: "ulozeni" },
      { label: "Míra uložení", value: "3,34 %", delta: { text: "−0,06 p. b.", trend: "down" } },
      { label: "Sdílení", value: "2 486", delta: { text: "+11,0 %", trend: "up" } },
    ],
    charts: CHARTS["28"],
    tip: TIP,
    top: demoTopReels,
  },
  "7": {
    network: "instagram",
    period: "7",
    range: "5.–11. 12. 2026",
    coverage: "4 ze 4 příspěvků s daty",
    metrics: [
      { label: "Součet dosahů", value: "94 280", delta: { text: "+30,3 %", trend: "up" }, chart: "dosah" },
      { label: "Uložení", value: "3 670", delta: { text: "+63,1 %", trend: "up" }, chart: "ulozeni" },
      { label: "Míra uložení", value: "3,89 %", delta: { text: "+0,78 p. b.", trend: "up" } },
      { label: "Sdílení", value: "814", delta: { text: "+25,2 %", trend: "up" } },
    ],
    charts: CHARTS["7"],
    tip: TIP,
    top: demoTopReels,
  },
};

export { IMAGE as RESULT_IMAGES };

/** "21 / Porovnání obsahu" */
export const demoCompare = {
  subtitle: "Sever Outdoor    /    Instagram    /    Prvních 72 hodin po vydání",
  next: "Otestuj výzvu k uložení i u noční výpravy. Výsledek porovnej opět po 72 hodinách.",
  posts: demoTopReels,
};

/** "22 / Ráno na hřebeni" (Figma 4:23) */
export const demoPostResults: PostResult[] = [
  {
    id: "rano-na-hrebeni",
    title: "Ráno na hřebeni",
    subtitle: "Sever Outdoor    /    Instagram Reel    /    10. prosince 2026 v 7:30",
    preview: {
      profile: { name: "sever.outdoor", detail: "Česká republika" },
      text: "První světlo na hřebeni stojí za každé brzké vstávání. Ulož si trasu na příští víkend.",
      image: IMAGE.trek,
      duration: "0:18",
    },
    complete: true,
    metrics: [
      { label: "Dosah", value: "32 480" },
      { label: "Uložení", value: "1 624" },
      { label: "Míra uložení", value: "5,0 %" },
    ],
    benchmark: {
      title: "Míra uložení oproti podobným Reels",
      rows: [
        { label: "Tento Reel", value: "5,0 %", share: 1 },
        { label: "Medián 6 Reels", value: "3,2 %", share: 312 / 487, median: true },
      ],
      note: "Rozdíl oproti mediánu je 1,8 procentního bodu.",
    },
    next: {
      title: "Funguje výzva k uložení i u noční výpravy?",
      text: "V dalším Reelu nech stejnou výzvu a změň téma. Samotné srovnání neukazuje, jestli za rozdílem stála výzva, téma nebo čas vydání.",
      link: "Otevřít koncept Noc pod hvězdami",
      href: "/prispevky/novy/instagram",
    },
  },
];

const ADVICE = {
  title: "Co otestovat dál",
  finding: "U Reelu Ráno na hřebeni připadlo na 100 zasažených účtů 5 uložení. U šesti podobných Reels je medián 3,2.",
  plan: "V další výpravě zopakujeme výzvu k uložení. Výsledek znovu odečteme za 72 hodin.",
};

/** "23 / Report pro vedení" (4:24) and "29 / Týdenní report" (4:30) */
export const demoReports: Record<ResultPeriod, NetworkReport> = {
  "28": {
    period: "28",
    subtitle: "Náhled    /    Instagram    /    14. 11. – 11. 12. 2026",
    eyebrow: "SEVER OUTDOOR    /    INSTAGRAM    /    28 DNÍ",
    headline: "Dosah roste rychleji než počet uložení.",
    summary: "Počet uložení vzrostl o 16,6 %, součet dosahů o 18,5 %. Míra uložení proto mírně klesla.",
    image: IMAGE.trek,
    metrics: demoNetworkResults["28"].metrics,
    chart: { ...CHARTS["28"].ulozeni, title: "Uložení" },
    advice: ADVICE,
    footer: "18 z 19 příspěvků   /   Srovnání se 17. 10. – 13. 11.   /   Prvních 72 hodin po vydání   /   Modelová data",
  },
  "7": {
    period: "7",
    subtitle: "Náhled    /    Instagram    /    5.–11. 12. 2026",
    eyebrow: "SEVER OUTDOOR    /    INSTAGRAM    /    7 DNÍ",
    headline: "Míra uložení vzrostla na 3,89 %.",
    summary: "Součet dosahů se zvýšil o 30,3 %. Nejvíc uložení získal Reel Ráno na hřebeni.",
    image: IMAGE.trek,
    metrics: demoNetworkResults["7"].metrics,
    chart: { ...CHARTS["7"].ulozeni, title: "Uložení" },
    advice: ADVICE,
    footer: "4 ze 4 příspěvků   /   Srovnání s 28. 11. – 4. 12.   /   Prvních 72 hodin po vydání   /   Modelová data",
  },
};

const CAMPAIGN = { campaign: "Zimní výpravy", author: "Klára Veselá" };
const APPROVED = "Jakub Čech   ·   14. 12.";

function live(reach: string, saves: string, rate: string) {
  return {
    kind: "performance" as const,
    window: "live" as const,
    metrics: [
      { label: "Dosah", value: reach },
      { label: "Uložení", value: saves },
      { label: "Míra uložení", value: rate },
    ],
  };
}

function after72h(reach: string, saves: string, rate: string) {
  return { ...live(reach, saves, rate), window: "72h" as const };
}

/**
 * Posts of the December plan opened from a card (30–38) or from "Vybrané Reels" (39, 40).
 * Matched to the plan's demo posts by date and time; the titles are the full ones from the
 * detail screens.
 */
export const demoPostRecords: PostRecord[] = [
  {
    slug: "vychod-nad-ledovcem",
    title: "Východ nad ledovcem",
    network: "instagram",
    format: "reel",
    state: "published",
    date: "2026-12-14",
    time: "07:30",
    media: { image: IMAGE.ledovec },
    caption: "První světlo na ledovci. Tak začíná naše zimní série z hor.",
    ...CAMPAIGN,
    panel: live("9 720", "283", "2,91 %"),
  },
  {
    slug: "batoh-na-jeden-den",
    title: "Batoh na jeden den",
    network: "facebook",
    format: "photo",
    state: "published",
    date: "2026-12-14",
    time: "14:00",
    media: { image: IMAGE.batoh },
    caption: "Na jednodenní výlet stačí dvacet litrů. Co v batohu nikdy nenecháváte doma?",
    ...CAMPAIGN,
    panel: live("12 640", "253", "2,00 %"),
  },
  {
    slug: "jezero-pred-zimou",
    title: "Jezero před zimou",
    network: "instagram",
    format: "carousel",
    state: "published",
    date: "2026-12-15",
    time: "09:00",
    media: { image: IMAGE.jezero },
    caption: "U jezera už je ráno pod nulou. Tři zastávky, ze kterých se ti nebude chtít domů.",
    ...CAMPAIGN,
    panel: live("8 610", "191", "2,22 %"),
  },
  {
    slug: "po-praci-na-stenu",
    title: "Po práci na stěnu",
    network: "tiktok",
    format: "video",
    state: "scheduled",
    date: "2026-12-15",
    time: "17:30",
    media: { image: IMAGE.stena },
    caption: "Zavři notebook a vezmi lezečky. Dneska se potkáme na stěně.",
    ...CAMPAIGN,
    panel: { kind: "release", mode: "missing_access", approval: APPROVED },
  },
  {
    slug: "z-deniku-vyprav",
    title: "Z deníku výprav",
    network: "linkedin",
    format: "photo",
    state: "scheduled",
    date: "2026-12-16",
    time: "08:45",
    media: { tile: { lines: ["DENÍK", "VÝPRAV"], tone: "espresso" } },
    caption: "Proč si ještě pořád vedeme papírový deník? O výpravách píšeme od první cesty do hor.",
    ...CAMPAIGN,
    panel: { kind: "release", mode: "ready", approval: APPROVED },
  },
  {
    slug: "vecer-u-ohne",
    title: "Večer u ohně",
    network: "instagram",
    format: "photo",
    state: "scheduled",
    date: "2026-12-17",
    time: "16:00",
    media: { image: IMAGE.ohen },
    caption: "Poslední světlo večera, parta přátel a dobře rozdělaný oheň.",
    ...CAMPAIGN,
    panel: { kind: "release", mode: "ready", approval: APPROVED },
  },
  {
    slug: "zimni-vybava",
    title: "Zimní výbava",
    network: "facebook",
    format: "photo",
    state: "scheduled",
    date: "2026-12-19",
    time: "10:00",
    media: { tile: { lines: ["ZIMNÍ", "VÝBAVA"], tone: "apricot" } },
    caption: "Jak se obléct na zimní přechod? Rozdělte si výbavu do tří vrstev.",
    ...CAMPAIGN,
    panel: { kind: "release", mode: "ready", approval: APPROVED },
  },
  {
    slug: "cesta-k-jezeru",
    title: "Cesta k jezeru",
    network: "instagram",
    format: "reel",
    state: "draft",
    date: "2026-12-19",
    time: "18:00",
    media: { image: IMAGE.jezero },
    caption: "Vydejte se po břehu k poslednímu domu s výhledem.",
    ...CAMPAIGN,
    panel: { kind: "release", mode: "draft", approval: "Zatím neodesláno" },
  },
  {
    slug: "vikend-v-udoli",
    title: "Víkend v údolí",
    network: "instagram",
    format: "carousel",
    state: "scheduled",
    date: "2026-12-20",
    time: "10:30",
    media: { image: IMAGE.udoli },
    caption: "Pět zastávek v údolí, kam se vždycky rádi vracíme.",
    ...CAMPAIGN,
    panel: { kind: "release", mode: "ready", approval: APPROVED },
  },
  {
    slug: "podzim-v-udoli",
    title: "Podzim v údolí",
    network: "instagram",
    format: "reel",
    state: "published",
    date: "2026-12-07",
    time: "08:15",
    media: { image: IMAGE.udoli },
    caption: "Průvodce naším oblíbeným údolím před prvním sněhem.",
    ...CAMPAIGN,
    panel: after72h("26 200", "1 048", "4,00 %"),
  },
  {
    slug: "prvni-cesta-na-stenu",
    title: "První cesta na stěnu",
    network: "instagram",
    format: "reel",
    state: "published",
    date: "2026-12-09",
    time: "06:30",
    media: { image: IMAGE.stena },
    caption: "Začínáš lézt? Tři postřehy z první lekce na skále.",
    ...CAMPAIGN,
    panel: after72h("21 600", "648", "3,00 %"),
  },
];

/**
 * Detail record of a plan post: the prototype's screen where there is one, otherwise the
 * post's own data with the panel its state calls for.
 */
export function demoPostRecord(post: PostDetail): PostRecord {
  const known = demoPostRecords.find((item) => item.date === post.date && item.time === post.time);
  if (known) return known;
  return { ...fallbackRecord(post), panel: fallbackPanel(post) };
}

/** Panel of a post the prototype has no screen for: by its state and, once published, its age. */
function fallbackPanel(post: PostDetail): PostRecord["panel"] {
  if (post.state === "published") {
    // The demo's "now" is 15. 12. 2026 at 12:00; posts older than 72 hours lack only their data.
    const hours = (Date.parse(`${demoToday}T12:00`) - Date.parse(`${post.date}T${post.time}`)) / 3_600_000;
    return { ...live("–", "–", "–"), window: hours < 72 ? "live" : "missing" };
  }
  if (post.state === "draft") return { kind: "release", mode: "draft", approval: "Zatím neodesláno" };
  if (post.state === "scheduled") {
    // A profile whose access expired cannot publish until someone signs in again.
    const mode = demoAccountsNeedingRenewal.includes(post.network) ? "missing_access" : "ready";
    return { kind: "release", mode, approval: APPROVED };
  }
  return { kind: "release", mode: "pending", approval: "Odesláno ke schválení" };
}

function fallbackRecord(post: PostDetail): Omit<PostRecord, "panel"> {
  return {
    slug: post.id,
    title: post.title,
    network: post.network,
    format: post.format,
    state: post.state,
    date: post.date,
    time: post.time,
    media: { image: post.image },
    caption: post.caption,
    ...CAMPAIGN,
  };
}

const NEXT_STEP = {
  instagram: "V dalším Reelu otestovat výzvu k uložení.",
  facebook: "Ověřit, jestli odkaz na trasu přivede víc návštěv.",
  linkedin: "Navázat na příběh týmu z přípravy výpravy.",
  tiktok: "Zkusit kratší úvod a porovnat dokoukanost.",
};

function brandRow(
  network: BrandNetworkRow["network"],
  main: [string, string],
  delta: string,
  success: [string, string],
  complete: string,
  period: ResultPeriod,
): BrandNetworkRow {
  return {
    network,
    main: { label: main[0], value: main[1] },
    delta: { text: delta, trend: delta.startsWith("+") ? "up" : "down" },
    success: { label: success[0], value: success[1] },
    complete,
    next: NEXT_STEP[network],
    href: network === "instagram" ? withPeriod(RESULTS, period) : undefined,
  };
}

/** "44 / Přehled sítí za 28 dní", "45 / … za 7 dní" and their summaries "46", "47" (Figma 10:1139–10:1142). */
export const demoBrandResults: Record<ResultPeriod, BrandResults> = {
  "28": {
    period: "28",
    range: "14. 11. – 11. 12. 2026",
    networks: "4 sítě",
    coverage: "47 z 50 příspěvků má úplná data.",
    rows: [
      brandRow("instagram", ["Součet dosahů", "289 640"], "+18,5 %", ["Míra uložení", "3,34 %"], "18 z 19", "28"),
      brandRow("facebook", ["Zobrazení", "156 230"], "+6,3 %", ["Kliknutí na odkaz", "2 340"], "12 z 12", "28"),
      brandRow("linkedin", ["Zobrazení", "48 750"], "+9,4 %", ["Kliknutí", "1 790"], "8 z 8", "28"),
      brandRow("tiktok", ["Přehrání", "212 415"], "−3,2 %", ["Dokoukanost", "29,1 %"], "9 z 11", "28"),
    ],
    summary: {
      headline: "Instagram má vyšší dosah. Na TikToku ubylo přehrání.",
      text: "Na LinkedInu vzrostla zobrazení o 9,4 %. Navážeme dalšími příběhy ze zákulisí.",
      footer: "Modelová data    /    47 z 50 příspěvků    /    Srovnání se 17. 10. – 13. 11.    /    Prvních 72 hodin po vydání",
    },
  },
  "7": {
    period: "7",
    range: "5.–11. 12. 2026",
    networks: "4 sítě",
    coverage: "11 z 12 příspěvků má úplná data.",
    rows: [
      brandRow("instagram", ["Součet dosahů", "94 280"], "+30,3 %", ["Míra uložení", "3,89 %"], "4 ze 4", "7"),
      brandRow("facebook", ["Zobrazení", "37 850"], "−4,2 %", ["Kliknutí na odkaz", "501"], "3 ze 3", "7"),
      brandRow("linkedin", ["Zobrazení", "15 320"], "+12,1 %", ["Kliknutí", "604"], "2 ze 2", "7"),
      brandRow("tiktok", ["Přehrání", "52 106"], "+1,8 %", ["Dokoukanost", "31,4 %"], "2 ze 3", "7"),
    ],
    summary: {
      headline: "Instagram získal o 63,1 % více uložení.",
      text: "U Facebooku se počet zobrazení proti předchozímu týdnu snížil o 4,2 %.",
      footer: "Modelová data    /    11 z 12 příspěvků    /    Srovnání s 28. 11. – 4. 12.    /    Prvních 72 hodin po vydání",
    },
  },
};

/** Strips under the week plan filtered to one network (Figma 6:1705, 12:1149 and their twins). */
export const demoPlanSummaries: Record<BrandNetworkRow["network"], PlanResultsSummary> = {
  instagram: {
    kind: "top",
    network: "instagram",
    eyebrow: "NEJUKLÁDANĚJŠÍ REEL",
    title: "Ráno na hřebeni",
    subtitle: "Instagram   /   prvních 72 hodin",
    image: IMAGE.trek,
    metrics: [
      { label: "Dosah", value: "32 480" },
      { label: "Uložení", value: "1 624" },
      { label: "Míra uložení", value: "5,0 %" },
    ],
    bars: [28, 21, 32, 29, 44, 35, 60],
    href: resultPostHref("rano-na-hrebeni"),
  },
  facebook: overviewSummary("facebook"),
  linkedin: overviewSummary("linkedin"),
  tiktok: overviewSummary("tiktok"),
};

function overviewSummary(network: BrandNetworkRow["network"]): PlanResultsSummary {
  const brand = demoBrandResults["28"];
  const row = brand.rows.find((item) => item.network === network)!;
  return {
    kind: "overview",
    network,
    subtitle: `Přehled za 28 dní   /   ${brand.range}`,
    metrics: [row.main, row.success],
    href: BRAND_RESULTS,
  };
}
