"use client";

import clsx from "clsx";
import { useState, useTransition } from "react";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn, Card } from "@/components/settings/parts";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import { connectHref } from "./parts";

export type Scope = "publish" | "results";

export const SCOPES: { value: Scope; title: string; text: string }[] = [
  {
    value: "publish",
    title: "Publikace a výsledky",
    text: "Tým může připravit příspěvky a po schválení je vydat. U publikovaného obsahu může sledovat výsledky.",
  },
  {
    value: "results",
    title: "Pouze výsledky",
    text: "Profil se zobrazí v analytice. Členové týmu z něj nemohou nic publikovat ani ho vybrat jako cíl v kalendáři.",
  },
];

export const scopeTitle = (scope: Scope) => SCOPES.find((s) => s.value === scope)!.title;

/** 155 px radio card with a 23 px ring ("Publikace a výsledky", "Pouze výsledky"). */
export function ScopeOption({
  option,
  checked,
  onSelect,
  width = 786,
  height = 155,
}: {
  option: { title: string; text: string };
  checked: boolean;
  onSelect: () => void;
  width?: number;
  height?: number;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      style={{ width, height }}
      className={clsx(
        "relative block rounded-[15px] text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        checked ? "border-[1.5px] border-primary bg-hint" : "border border-line bg-paper hover:border-[var(--choice-border)]",
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "absolute top-[22px] left-[22px] flex size-[23px] items-center justify-center rounded-full border-[1.5px] bg-paper",
          "border-[var(--choice-border)]",
        )}
      >
        {checked && <span className="size-[13px] rounded-full bg-primary" />}
      </span>
      <span className="absolute top-[19px] left-[62px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{option.title}</span>
      <span className="absolute top-[64px] left-[62px] right-[62px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">{option.text}</span>
    </button>
  );
}

/** "S07 / Rozsah přístupu": how the new profile will be used, with the summary to confirm. */
export function AccessScope({
  network,
  profile,
  handle,
  brand = "Sever Outdoor",
  note = "Tady si připojení jen vyzkoušíš. Do skutečného profilu nezasáhneš.",
  backHref,
  confirm,
}: {
  network: Network;
  profile: string;
  handle: string;
  brand?: string;
  note?: string;
  backHref?: string;
  /** Live app: connects the profile with the chosen access (a Server Function). */
  confirm?: (resultsOnly: boolean) => Promise<{ error: string } | void>;
}) {
  const [scope, setScope] = useState<Scope>("publish");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = () =>
    start(async () => {
      setError(null);
      const result = await confirm?.(scope === "results");
      if (result?.error) setError(result.error);
    });
  return (
    <div className="mt-6 flex gap-[21px]">
      <Card className="relative h-[615px] min-w-0 flex-1">
        <h2 className="absolute top-[26px] left-[27px] text-[24px] leading-[33px] font-bold tracking-[-0.023em] text-ink">Jak chceš účet používat?</h2>
        <p className="absolute top-[73px] left-[27px] text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">Nastavení se vztahuje pouze na vybraný profil.</p>
        <div role="radiogroup" aria-label="Jak chceš účet používat?" className="absolute top-[131px] left-[26px] flex flex-col gap-5">
          {SCOPES.map((option) => (
            <ScopeOption key={option.value} option={option} checked={scope === option.value} onSelect={() => setScope(option.value)} />
          ))}
        </div>
        <div className="absolute top-[504px] left-[26px] right-[26px] h-px bg-line" />
        <p className="absolute top-[549px] left-[26px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">Práva konkrétních kolegů spravuješ samostatně.</p>
        <Btn href="/nastaveni/uzivatele" tone="outline-bold" height={46} width={209} className="absolute top-[535px] left-[603px]">
          <span className="whitespace-pre">{"Uživatelé a role  →"}</span>
        </Btn>
      </Card>

      <Card className="relative h-[615px] flex-1">
        <h2 className="absolute top-[27px] left-[25px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] text-ink">Před připojením</h2>
        <NetworkBadge network={network} size={50} className="absolute top-[96px] left-[25px]" />
        <p className="absolute top-[96px] left-[93px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{handle}</p>
        <p className="absolute top-[125px] left-[93px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-muted">{NETWORK_LABEL[network]}</p>
        <div className="absolute top-[178px] left-[25px] h-px w-[431px] bg-line" />
        <p className="absolute top-[209px] left-[25px] text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">Značka</p>
        <p className="absolute top-[234px] left-[25px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">{brand}</p>
        <p className="absolute top-[288px] left-[25px] text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">Oprávnění</p>
        <p className="absolute top-[314px] left-[25px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink" aria-live="polite">
          {scopeTitle(scope)}
        </p>
        <p
          role={error ? "alert" : undefined}
          className={clsx("absolute top-[392px] left-[25px] w-[412px] text-[15px] leading-[23px] font-medium tracking-[-0.01em]", error ? "text-[var(--state-changes-fg)]" : "text-muted")}
        >
          {error ?? note}
        </p>
        {confirm ? (
          <Btn tone="primary" height={48} width={431} className="absolute top-[485px] left-[25px]" onClick={submit}>
            {pending ? "Připojuji…" : "Potvrdit připojení"}
          </Btn>
        ) : (
          <Btn
            href={connectHref(network, "hotovo", { profil: profile, rozsah: scope === "results" ? "vysledky" : undefined })}
            tone="primary"
            height={48}
            width={431}
            className="absolute top-[485px] left-[25px]"
          >
            Potvrdit připojení
          </Btn>
        )}
        <Btn href={backHref ?? connectHref(network, "")} tone="plain" height={42} width={431} className="absolute top-[549px] left-[25px]">
          <span className="whitespace-pre">{"←   Změnit profil"}</span>
        </Btn>
      </Card>
    </div>
  );
}
