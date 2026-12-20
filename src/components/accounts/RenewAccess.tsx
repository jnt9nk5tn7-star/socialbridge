import { notFound } from "next/navigation";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { NETWORK_LOCATIVE } from "@/components/editor/routes";
import { Btn, Card } from "@/components/settings/parts";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { findAccount } from "@/lib/demo-settings";
import { ACCOUNTS, TrailHeader, accountHref, asNetwork } from "./parts";

/**
 * "S09 / Obnovení přístupu" and "S10 / Přístup obnoven": the profile, the post waiting for
 * the connection, and the three steps of renewing.
 */
export function RenewAccess({ account, renewed }: { account: SocialAccount; renewed: boolean }) {
  const network: Network = account.network;
  const steps = [
    { title: "Připojený účet", text: "Obnovuješ přístup pro původní profil. Nevznikne další záznam účtu." },
    { title: "Oprávnění", text: "Přístup k výsledkům a vydávání příspěvků má stejný rozsah jako dřív." },
    { title: "Ověření", text: `V ukázce se k ${NETWORK_LOCATIVE[network]} nepřihlašuješ. Stav připojení se změní jen v prototypu.` },
  ];
  return (
    <div className="mt-[27px] flex gap-[22px]">
      <Card className="relative h-[691px] w-[829px] shrink-0">
        <NetworkBadge network={network} size={60} className="absolute top-[29px] left-[29px]" />
        <h2 className="absolute top-[26px] left-[108px] text-[24px] leading-[33px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{account.handle}</h2>
        <p className="absolute top-[66px] left-[108px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
          {`${NETWORK_LABEL[network]}   /   ${account.brand}`}
        </p>
        <span
          className={`absolute top-[37px] left-[605px] inline-flex h-7 w-[191px] items-center justify-center gap-[7px] rounded-[9px] text-[13px] leading-[18px] font-bold tracking-[-0.005em] ${
            renewed ? "bg-mint text-green" : "bg-sand text-amber"
          }`}
        >
          <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
          {renewed ? "Připojeno" : "Čeká na obnovení"}
        </span>
        <div className="absolute top-[126px] left-[28px] h-px w-[771px] bg-line" />
        <h3 className="absolute top-[170px] left-[29px] text-[23px] leading-[31px] font-bold tracking-[-0.023em] text-ink">
          {renewed ? "Profil je připravený k vydání" : "Před vydáním ověř připojení"}
        </h3>
        <p className="absolute top-[232px] left-[29px] w-[753px] text-[17px] leading-[26px] font-medium tracking-[-0.01em] text-text">
          {renewed
            ? "Původní publikace zůstávají ve frontě. Vydání schváleného videa je opět naplánované na dnešních 17:30."
            : "Zkontroluj, že obnovuješ správný profil. Po potvrzení získá znovu přístup k publikaci a výsledkům."}
        </p>
        <div className={`absolute top-[354px] left-[29px] h-[121px] w-[769px] rounded-[15px] px-[22px] pt-[22px] ${renewed ? "bg-mint" : "bg-sand"}`}>
          <p className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">Video „Po práci na stěnu“</p>
          <p className="mt-4 text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-text">{"Út 15. 12.   /   17:30"}</p>
        </div>
        <div className="absolute top-[557px] left-[29px] h-px w-[769px] bg-line" />
        <Btn href={renewed ? `${ACCOUNTS}?obnoveno=${network}` : ACCOUNTS} tone="outline-bold" height={49} width={257} className="absolute top-[594px] left-[29px]">
          {renewed ? "Zobrazit účty" : "Zrušit"}
        </Btn>
        <Btn href={renewed ? "/plan" : accountHref(network, "obnoveno")} tone="primary" height={49} width={328} className="absolute top-[594px] left-[470px]">
          {renewed ? "Otevřít plán" : "Obnovit přístup"}
        </Btn>
      </Card>

      <Card className="relative h-[691px] flex-1">
        <h2 className="absolute top-[26px] left-6 text-[22px] leading-[30px] font-bold tracking-[-0.023em] text-ink">Průběh obnovení</h2>
        <ol className="absolute top-[105px] left-6 flex w-[433px] flex-col gap-[117px]">
          {steps.map((step, i) => (
            <li key={step.title} className="relative h-9 pl-[52px]">
              <span className="absolute top-0 left-0 flex size-9 items-center justify-center rounded-[12px] bg-hint text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-primary">
                {`0${i + 1}`}
              </span>
              <p className="pt-1 text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">{step.title}</p>
              <p className="mt-[17px] w-[381px] text-[15px] leading-[23px] font-medium tracking-[-0.01em] text-text">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="absolute top-[557px] left-6 h-px w-[443px] bg-line" />
        <Btn href={ACCOUNTS} tone="soft" height={48} width={443} className="absolute top-[594px] left-6">
          <span className="font-bold">Přehled účtů</span>
        </Btn>
      </Card>
    </div>
  );
}

/** Shared by "S09 / Obnovení přístupu" and "S10 / Přístup obnoven". */
export async function RenewPage({ params, renewed }: { params: Promise<{ sit: string }>; renewed: boolean }) {
  const network = asNetwork((await params).sit);
  const account = network && findAccount(network);
  if (!network || !account) notFound();
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty", href: ACCOUNTS }, { label: renewed ? "Připojeno" : "Potvrzení profilu" }]}
        title={renewed ? "Přístup je obnovený" : `Obnovit přístup k ${NETWORK_LOCATIVE[network]}`}
        actionsTop={44}
        actions={
          <Btn href={ACCOUNTS} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <RenewAccess account={account} renewed={renewed} />
    </>
  );
}

