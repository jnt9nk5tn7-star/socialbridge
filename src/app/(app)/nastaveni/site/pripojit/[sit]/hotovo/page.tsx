import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConnectSteps } from "@/components/accounts/ConnectSteps";
import { ACCOUNTS, CONNECT, TrailHeader, accountHref, asNetwork } from "@/components/accounts/parts";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn, Card } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import { findCandidate } from "@/lib/demo-settings";
import { accountById, getAccounts, settingsSource } from "@/components/settings/source";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/pripojit/[sit]/hotovo">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [{ profil, rozsah, ucet }, source] = await Promise.all([searchParams, settingsSource()]);
  let candidate: { id: string; name: string };
  let resultsOnly = rozsah === "vysledky";
  let listHref: string;
  let manageHref: string;
  if (source.demo) {
    candidate = findCandidate(network, typeof profil === "string" ? profil : undefined);
    const list = new URLSearchParams({ pripojeno: network, profil: candidate.id, ...(resultsOnly ? { rozsah: "vysledky" } : {}) });
    listHref = `${ACCOUNTS}?${list}`;
    manageHref = `${accountHref(network, "ucet")}?profil=${candidate.id}${resultsOnly ? "&rozsah=vysledky" : ""}`;
  } else {
    const account = await accountById(typeof ucet === "string" ? ucet : undefined);
    if (!account || account.network !== network) notFound();
    const primary = (await getAccounts()).find((a) => a.network === network && a.primary)?.id === account.id;
    candidate = { id: account.id, name: account.handle };
    resultsOnly = account.resultsOnly;
    listHref = ACCOUNTS;
    manageHref = primary ? accountHref(network) : `${accountHref(network, "ucet")}?profil=${account.id}`;
  }
  return (
    <div className="mt-[25px] flex gap-[23px]">
      <Card className="relative h-[612px] min-w-0 flex-1">
        <span className="absolute top-7 left-[29px] flex size-[62px] items-center justify-center rounded-full bg-mint text-[19px] leading-[26px] font-bold tracking-[-0.023em] text-green">
          OK
        </span>
        <h2 className="absolute top-[123px] left-[29px] text-[26px] leading-[36px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
          {`Profil je ve správě značky ${source.brand.name}.`}
        </h2>
        <NetworkBadge network={network} size={50} className="absolute top-[205px] left-[25px]" />
        <p className="absolute top-[205px] left-[93px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{candidate.name}</p>
        <p className="absolute top-[234px] left-[93px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-muted">{NETWORK_LABEL[network]}</p>
        <div className="absolute top-[287px] right-[25px] left-[25px] h-px bg-line" />
        <div className="absolute top-[324px] right-[27px] left-[27px] h-[135px] rounded-[14px] bg-bg px-[19px] pt-[21px] tracking-[-0.01em]">
          <p className="text-[17px] leading-[23px] font-bold text-ink">{resultsOnly ? "Pouze výsledky" : "Publikace a výsledky"}</p>
          <p className="mt-5 text-[16px] leading-[22px] font-medium text-text">
            {resultsOnly
              ? "Tým může procházet výsledky. Publikace na tomto účtu zůstává vypnutá."
              : "Tým může plánovat obsah. Před vydáním zkontrolujeme přístup a stav schválení."}
          </p>
        </div>
        <Btn href={listHref} tone="primary" height={50} width={276} className="absolute top-[515px] left-[29px]">
          Zobrazit všechny účty
        </Btn>
        <Btn href={`${CONNECT}?pripojeno=${network}&profil=${candidate.id}`} tone="outline-bold" height={50} width={228} className="absolute top-[515px] left-[322px]">
          Připojit další síť
        </Btn>
      </Card>
      <Card className="relative h-[612px] flex-1">
        <h2 className="absolute top-[26px] left-[25px] text-[21px] leading-[29px] font-bold tracking-[-0.023em] text-ink">Kdo má přístup?</h2>
        <p className="absolute top-[86px] left-[25px] w-[418px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">
          Zkontroluj oprávnění v týmu. Nové členy můžeš přizvat i později.
        </p>
        <Btn href="/nastaveni/uzivatele" tone="soft" height={47} width={421} className="absolute top-[171px] left-[25px]">
          <span className="font-bold whitespace-pre">{"Spravovat uživatele  →"}</span>
        </Btn>
        <div className="absolute top-[272px] left-[25px] h-px w-[420px] bg-line" />
        <h3 className="absolute top-[314px] left-[25px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] text-ink">Chceš změnit účet?</h3>
        <p className="absolute top-[362px] left-[25px] w-[418px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">
          Ve správě profilu najdeš rozsah přístupu i možnost účet bezpečně odpojit.
        </p>
        <Btn href={manageHref} tone="outline-bold" height={47} width={421} className="absolute top-[458px] left-[25px]">
          Spravovat připojený profil
        </Btn>
      </Card>
    </div>
  );
}

/** "S08 / Účet připojen" (Figma 24:2883). */
export default function ConnectedPage(props: PageProps<"/nastaveni/site/pripojit/[sit]/hotovo">) {
  return (
    <>
      <TrailHeader
        trail={[
          { label: "Nastavení", href: "/nastaveni" },
          { label: "Sítě a účty", href: ACCOUNTS },
          { label: "Nový účet   /   Hotovo" },
        ]}
        title="Účet je připojený"
        actionsTop={44}
        actions={
          <Btn href={ACCOUNTS} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <ConnectSteps current={3} />
      <Suspense>
        <Content {...props} />
      </Suspense>
    </>
  );
}
