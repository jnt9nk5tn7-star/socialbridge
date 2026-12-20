import { notFound } from "next/navigation";
import { NETWORK_LOCATIVE } from "@/components/editor/routes";
import { findAccount } from "@/lib/demo-settings";
import { ACCOUNTS, accountHref, asNetwork } from "./parts";
import { StatusFlow } from "./StatusFlow";

/** "S09 / Obnovení přístupu" and "S10 / Přístup obnoven". */
export async function RenewPage({ params, renewed }: { params: Promise<{ sit: string }>; renewed: boolean }) {
  const network = asNetwork((await params).sit);
  const account = network && findAccount(network);
  if (!network || !account) notFound();
  return (
    <StatusFlow
      account={account}
      listHref={renewed ? `${ACCOUNTS}?obnoveno=${network}` : ACCOUNTS}
      crumb={renewed ? "Připojeno" : "Potvrzení profilu"}
      title={renewed ? "Přístup je obnovený" : `Obnovit přístup k ${NETWORK_LOCATIVE[network]}`}
      chip={renewed ? { label: "Připojeno", tone: "mint" } : { label: "Čeká na obnovení", tone: "sand" }}
      heading={renewed ? "Profil je připravený k vydání" : "Před vydáním ověř připojení"}
      text={
        renewed
          ? "Původní publikace zůstávají ve frontě. Vydání schváleného videa je opět naplánované na dnešních 17:30."
          : "Zkontroluj, že obnovuješ správný profil. Po potvrzení získá znovu přístup k publikaci a výsledkům."
      }
      box={{ title: "Video „Po práci na stěnu“", text: "Út 15. 12.   /   17:30", tone: renewed ? "mint" : "sand" }}
      secondary={renewed ? { label: "Zobrazit účty", href: `${ACCOUNTS}?obnoveno=${network}` } : { label: "Zrušit", href: ACCOUNTS }}
      primary={renewed ? { label: "Otevřít plán", href: "/plan" } : { label: "Obnovit přístup", href: accountHref(network, "obnoveno") }}
      stepsTitle="Průběh obnovení"
      steps={[
        { title: "Připojený účet", text: "Obnovuješ přístup pro původní profil. Nevznikne další záznam účtu." },
        { title: "Oprávnění", text: "Přístup k výsledkům a vydávání příspěvků má stejný rozsah jako dřív." },
        { title: "Ověření", text: `V ukázce se k ${NETWORK_LOCATIVE[network]} nepřihlašuješ. Stav připojení se změní jen v prototypu.` },
      ]}
    />
  );
}
