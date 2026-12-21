import { NETWORKS, type Network } from "@/lib/domain";
import type { ChartMetric, ResultPeriod } from "@/lib/domain-results";

/** "19 / Výsledky" of a network; ?obdobi=7 and ?metrika=ulozeni pick 28, 20 and 43. */
export const RESULTS = "/vysledky";
/** "21 / Porovnání obsahu" */
export const RESULTS_COMPARE = `${RESULTS}/porovnani`;
/** "23 / Report pro vedení" and "29 / Týdenní report" */
export const RESULTS_REPORT = `${RESULTS}/report`;
/** "24 / Jak číst výsledky" */
export const RESULTS_METHOD = `${RESULTS}/metodika`;
/** "44, 45 / Přehled sítí" ("Výsledky značky") */
export const BRAND_RESULTS = `${RESULTS}/znacka`;
/** "46, 47 / Souhrn za všechny sítě" */
export const BRAND_SUMMARY = `${BRAND_RESULTS}/souhrn`;

/** "22 / Ráno na hřebeni" and the other posts opened from the results. */
export function resultPostHref(id: string) {
  return `${RESULTS}/prispevek/${id}`;
}

export function readPeriod(value: unknown): ResultPeriod {
  return value === "7" ? "7" : "28";
}

export function readChartMetric(value: unknown): ChartMetric {
  return value === "ulozeni" ? "ulozeni" : "dosah";
}

/** A results page with the period carried in the query (?obdobi=7); 28 days is the default. */
export function withPeriod(path: string, period: ResultPeriod, extra: Record<string, string> = {}) {
  const query = new URLSearchParams({ ...(period === "7" ? { obdobi: "7" } : {}), ...extra }).toString();
  return query ? `${path}?${query}` : path;
}

/** ?sit=facebook: the network a results page shows; Instagram (the pilot) needs no parameter. */
export function networkQuery(network: Network): Record<string, string> {
  return network === "instagram" ? {} : { sit: network };
}

export function readNetwork(value: unknown): Network | undefined {
  return (NETWORKS as readonly string[]).includes(String(value)) ? (value as Network) : undefined;
}
