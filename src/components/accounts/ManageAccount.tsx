"use client";

import { useState, useTransition } from "react";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn, Card } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { type Scope, ScopeOption } from "./AccessScope";
import { ACCOUNTS, AccountStatusChip, accountHref } from "./parts";

const OPTIONS: { value: Scope; title: string; text: string }[] = [
  { value: "publish", title: "Publikace a výsledky", text: "Umožnit plánování příspěvků, publikaci a měření výsledků." },
  { value: "results", title: "Pouze výsledky", text: "Povolit čtení metrik. Publikace z tohoto profilu bude vypnutá." },
];

/** "S17 / Správa přidaného účtu": the access of an extra profile and the way to disconnect it. */
export function ManageAccount({
  account,
  save,
}: {
  account: SocialAccount;
  /** Live app: stores the access (a Server Function that returns to the list). */
  save?: (resultsOnly: boolean) => Promise<{ error: string } | void>;
}) {
  const [scope, setScope] = useState<Scope>(account.access === "Pouze výsledky" ? "results" : "publish");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const saved = new URLSearchParams({
    pripojeno: account.network,
    profil: account.profile ?? "",
    ...(scope === "results" ? { rozsah: "vysledky" } : {}),
  });
  return (
    <div className="mt-[27px] flex gap-[22px]">
      <Card className="relative h-[691px] min-w-0 flex-1">
        <NetworkBadge network={account.network} size={50} className="absolute top-[31px] left-[25px]" />
        <h2 className="absolute top-[31px] left-[93px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{account.handle}</h2>
        <p className="absolute top-[60px] left-[93px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-muted">{NETWORK_LABEL[account.network]}</p>
        <AccountStatusChip status={account.status} width={131} className="absolute top-10 left-[668px]" />
        <div className="absolute top-[113px] left-[25px] right-[25px] h-px bg-line" />
        <h3 className="absolute top-[155px] left-[25px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] text-ink">Nastavení přístupu</h3>
        <p className="absolute top-[204px] left-[25px] text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
          Rozsah přístupu můžeš pro tento profil kdykoli změnit.
        </p>
        <div role="radiogroup" aria-label="Nastavení přístupu" className="absolute top-[257px] left-[25px] flex flex-col gap-[15px]">
          {OPTIONS.map((option) => (
            <ScopeOption key={option.value} option={option} width={776} height={128} checked={scope === option.value} onSelect={() => setScope(option.value)} />
          ))}
        </div>
        <div className="absolute top-[572px] left-[25px] right-[25px] h-px bg-line" />
        <p
          role={error ? "alert" : undefined}
          className={`absolute top-[616px] left-[25px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] ${error ? "text-[var(--state-changes-fg)]" : "text-muted"}`}
        >
          {error ?? "Použije se po uložení."}
        </p>
        {save ? (
          <Btn
            tone="primary"
            height={48}
            width={261}
            className="absolute top-[602px] left-[540px]"
            onClick={() =>
              start(async () => {
                setError(null);
                const result = await save(scope === "results");
                if (result?.error) setError(result.error);
              })
            }
          >
            {pending ? "Ukládám…" : "Uložit oprávnění"}
          </Btn>
        ) : (
          <Btn href={`${ACCOUNTS}?${saved}`} tone="primary" height={48} width={261} className="absolute top-[602px] left-[540px]">
            Uložit oprávnění
          </Btn>
        )}
      </Card>

      <Card className="relative h-[691px] flex-1">
        <h2 className="absolute top-[26px] left-6 text-[22px] leading-[30px] font-bold tracking-[-0.023em] text-ink">Přístup týmu</h2>
        <p className="absolute top-[86px] left-6 w-[438px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">
          {`Role jednotlivých uživatelů může změnit správce prostoru ${account.brand}.`}
        </p>
        <Btn href="/nastaveni/uzivatele" tone="soft" height={46} width={443} className="absolute top-[172px] left-6">
          <span className="font-bold">Správa uživatelů</span>
        </Btn>
        <div className="absolute top-[280px] left-6 h-px w-[443px] bg-line" />
        <h3 className="absolute top-[332px] left-6 text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Odpojit profil</h3>
        <p className="absolute top-[387px] left-6 w-[438px] text-[16px] leading-[25px] font-medium tracking-[-0.01em] text-text">
          Přeruší se propojení s tímto profilem. Samotný účet na sociální síti zůstane beze změny.
        </p>
        <Btn
          href={`${accountHref(account.network, "ucet/odpojit")}?profil=${account.profile}`}
          tone="danger-soft"
          height={48}
          width={443}
          className="absolute top-[535px] left-6"
        >
          <span className="font-bold">Zkontrolovat odpojení</span>
        </Btn>
      </Card>
    </div>
  );
}
