/** Countries a workspace can be set up for; the code is what the workspace stores. */
export const COUNTRIES: Record<string, { name: string; city: string; timeZone: string }> = {
  CZ: { name: "Česko", city: "Praha", timeZone: "Europe/Prague" },
  SK: { name: "Slovensko", city: "Bratislava", timeZone: "Europe/Bratislava" },
  PL: { name: "Polsko", city: "Varšava", timeZone: "Europe/Warsaw" },
  DE: { name: "Německo", city: "Berlín", timeZone: "Europe/Berlin" },
  AT: { name: "Rakousko", city: "Vídeň", timeZone: "Europe/Vienna" },
};

export function countryOf(code: string) {
  return COUNTRIES[code] ?? COUNTRIES.CZ;
}
