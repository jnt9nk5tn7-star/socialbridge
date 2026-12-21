import clsx from "clsx";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { ActionButton } from "@/components/settings/ActionButton";
import { Btn, Card } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { ACCOUNTS, CONNECT, TrailHeader, accountHref } from "./parts";

/** "S18 / Potvrzení odpojení" and "S19 / Účet odpojen": one centred 1060 px card. */
export function Disconnect({
  account,
  done,
  disconnect,
  live = false,
}: {
  account: SocialAccount;
  done: boolean;
  live?: boolean;
  /** Live app: disconnects the profile (a Server Function that opens S19). */
  disconnect?: () => Promise<{ error: string } | void>;
}) {
  const manage = `${accountHref(account.network, "ucet")}?profil=${account.profile}`;
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty", href: ACCOUNTS }, { label: done ? "Odpojeno" : "Potvrzení odpojení" }]}
        title={done ? "Účet byl odpojen" : "Odpojit účet?"}
        actionsTop={44}
        actions={
          <Btn href={ACCOUNTS} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <Card className="relative mx-auto mt-[27px] h-[677px] w-[1060px]">
        <NetworkBadge network={account.network} size={50} className="absolute top-[33px] left-[25px]" />
        <h2 className="absolute top-[33px] left-[93px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{account.handle}</h2>
        <p className="absolute top-[62px] left-[93px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-muted">{NETWORK_LABEL[account.network]}</p>
        <span
          className={clsx(
            "absolute top-[42px] left-[885px] inline-flex h-7 w-[143px] items-center justify-center gap-[7px] rounded-[9px] text-[13px] leading-[18px] font-bold tracking-[-0.005em]",
            done ? "bg-well text-muted" : "bg-mint text-green",
          )}
        >
          <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
          {done ? "Odpojeno" : "Připojeno"}
        </span>
        <div className="absolute top-[115px] left-[25px] h-px w-[1008px] bg-line" />
        <h3 className="absolute top-[168px] left-7 text-[25px] leading-[34px] font-bold tracking-[-0.023em] text-ink">
          {done ? "Propojení už není aktivní" : "Zkontroluj, co se změní"}
        </h3>
        <p className="absolute top-[234px] left-7 w-[980px] text-[17px] leading-[27px] font-medium tracking-[-0.01em] text-text">
          {done
            ? `Profil už není součástí značky ${account.brand}. Pokud ho budeš znovu potřebovat, můžeš ho kdykoli připojit.`
            : "Pro tento profil skončí vydávání i načítání výsledků. Rozpracované příspěvky zůstanou v knihovně. Na sociální síti se žádný obsah nesmaže."}
        </p>
        <div className={clsx("absolute top-[365px] left-[27px] h-[122px] w-[1004px] rounded-[15px] px-[18px] pt-[18px]", done ? "bg-mint" : "bg-sand")}>
          <p className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">
            {done ? "Ostatní profily zůstaly připojené." : "Hlavní profil a další účty budou fungovat dál."}
          </p>
          <p className="mt-5 text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-text">{live ? "Změna se týká jen zvoleného propojení." : "Změna se týká jen zvoleného propojení v tomto prototypu."}</p>
        </div>
        <div className="absolute top-[545px] left-[27px] h-px w-[1004px] bg-line" />
        {done ? (
          <>
            <Btn href={ACCOUNTS} tone="primary" height={48} width={257} className="absolute top-[586px] left-[27px]">
              Zpět na přehled účtů
            </Btn>
            <Btn href={CONNECT} tone="outline-bold" height={48} width={276} className="absolute top-[586px] right-[27px]">
              Připojit další účet
            </Btn>
          </>
        ) : (
          <>
            <Btn href={manage} tone="outline-bold" height={48} width={222} className="absolute top-[586px] left-[27px]">
              Zrušit
            </Btn>
            {disconnect ? (
              <ActionButton action={disconnect} tone="danger" height={48} width={297} className="absolute top-[586px] left-[734px]">
                <span className="font-bold">Odpojit tento účet</span>
              </ActionButton>
            ) : (
              <Btn
                href={`${accountHref(account.network, "ucet/odpojeno")}?profil=${account.profile}`}
                tone="danger"
                height={48}
                width={297}
                className="absolute top-[586px] left-[734px]"
              >
                <span className="font-bold">Odpojit tento účet</span>
              </Btn>
            )}
          </>
        )}
      </Card>
    </>
  );
}
