import { notFound } from "next/navigation";
import { NETWORK_LOCATIVE } from "@/components/editor/routes";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import { demoBrand, findAccount } from "@/lib/demo-settings";
import { ACCOUNTS, accountHref, asNetwork } from "./parts";
import { StatusFlow } from "./StatusFlow";

/** "hlavní instagramový účet" */
const MAIN_ACCOUNT: Record<Network, string> = {
  instagram: "hlavní instagramový účet",
  facebook: "hlavní facebookovou stránku",
  linkedin: "hlavní firemní stránku na LinkedInu",
  tiktok: "hlavní tiktokový účet",
};

export type PauseStage = "confirm" | "paused" | "resume";

/** "S15 / Pozastavit publikaci", "S16 / Publikace pozastavena" and "S20 / Obnovit publikaci". */
export async function PausePage({ params, stage }: { params: Promise<{ sit: string }>; stage: PauseStage }) {
  const network = asNetwork((await params).sit);
  const account = network && findAccount(network);
  if (!network || !account) notFound();
  const where = `${NETWORK_LABEL[network]}   /   ${account.brand}`;
  const steps = [
    { title: "Profil značky", text: `Změna platí pouze pro ${MAIN_ACCOUNT[network]} značky ${demoBrand.name}.` },
    { title: "Schvalování", text: "Příprava a kontrola příspěvků zůstávají dostupné. Schválení nemění stav profilu." },
    { title: "Ruční kontrola", text: "Zmeškané příspěvky vyžadují nový termín. Po obnovení je zkontroluj v kalendáři." },
  ];
  const common = { account, steps, stepsTitle: "Rozsah změny" };

  if (stage === "confirm") {
    return (
      <StatusFlow
        {...common}
        crumb="Pozastavení publikace"
        title="Pozastavit publikaci?"
        chip={{ label: "Aktivní", tone: "mint" }}
        heading={`Zastaví se jen vydávání na ${NETWORK_LOCATIVE[network]}`}
        text="Tým může dál chystat obsah a sledovat výsledky. Schválené příspěvky na tomto účtu se nevydají, dokud publikaci znovu nepovolíš."
        box={{ title: `Týká se pouze ${account.handle}`, text: where, tone: "danger" }}
        secondary={{ label: "Zrušit", href: accountHref(network) }}
        primary={{ label: "Pozastavit publikaci", href: accountHref(network, "pozastaveno"), tone: "danger" }}
      />
    );
  }
  if (stage === "paused") {
    return (
      <StatusFlow
        {...common}
        listHref={`${ACCOUNTS}?pozastaveno=${network}`}
        crumb="Vydání pozastaveno"
        title="Publikace je pozastavená"
        chip={{ label: "Pozastaveno", tone: "danger" }}
        heading="Obsah zůstává v plánu"
        text="Schválené příspěvky čekají na obnovení vydávání. Ostatní profily a sítě pokračují ve svém běžném režimu."
        box={{ title: "Zkontroluj termíny v plánu", text: where, tone: "sand" }}
        secondary={{ label: "Obnovit publikaci", href: accountHref(network, "obnovit-publikaci") }}
        primary={{ label: "Zobrazit plán", href: "/plan" }}
      />
    );
  }
  return (
    <StatusFlow
      {...common}
      listHref={`${ACCOUNTS}?pozastaveno=${network}`}
      crumb="Obnovení publikace"
      title="Obnovit publikaci?"
      chip={{ label: "Pozastaveno", tone: "danger" }}
      heading="Budoucí termíny pokračují podle plánu"
      text="Pokud už termín některého příspěvku uplynul, automaticky se nevydá. Tým mu musí vybrat nový čas."
      box={{ title: "Povolíš budoucí vydávání", text: where, tone: "mint" }}
      secondary={{ label: "Zatím neobnovovat", href: accountHref(network, "pozastaveno") }}
      // A profile that needed renewal was renewed before it could be paused (S09/S10).
      primary={{ label: "Obnovit publikaci", href: `${accountHref(network)}${findAccount(network)?.status === "renew" ? "?obnoveno=1" : ""}` }}
    />
  );
}
