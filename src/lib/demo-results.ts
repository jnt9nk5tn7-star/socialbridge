import { resultPostHref } from "@/components/results/routes";
import type { ChartMetric, NetworkReport, NetworkResults, PostResult, RankedPost, ResultChart, ResultPeriod } from "./domain-results";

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
