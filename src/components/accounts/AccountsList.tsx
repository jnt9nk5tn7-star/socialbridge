import clsx from "clsx";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { FOCUS } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { AccountStatusChip, accountHref } from "./parts";

/**
 * "Seznam profilů" of S01: one 65 px row per profile, the whole row opens its settings
 * (S11–S14); an added "další účet" opens "Správa účtu" (S17).
 */
/** Settings of a listed profile, carrying a state the list was left in (paused, renewed). */
function settingsHref(account: SocialAccount) {
  if (!account.primary)
    return `${accountHref(account.network, "ucet")}?profil=${account.profile}${account.access === "Pouze výsledky" ? "&rozsah=vysledky" : ""}`;
  if (account.status === "paused") return `${accountHref(account.network)}?pozastaveno=1`;
  if (account.network === "tiktok" && account.status === "connected") return `${accountHref(account.network)}?obnoveno=1`;
  return accountHref(account.network);
}

export function AccountsList({ accounts }: { accounts: SocialAccount[] }) {
  return (
    <div className="mt-[22px] rounded-[18px] border border-line bg-paper">
      <div className="relative h-14 text-[13px] leading-[18px] font-bold tracking-[-0.005em] whitespace-nowrap text-muted" role="presentation">
        <span className="absolute top-[19px] left-6">Profil</span>
        <span className="absolute top-[19px] left-[401px]">Síť</span>
        <span className="absolute top-[19px] left-[593px]">Přístup</span>
        <span className="absolute top-[19px] left-[839px]">Stav</span>
        <span className="absolute top-[19px] left-[1054px]">Značka</span>
      </div>
      {accounts.length === 0 && (
        <p className="relative flex h-[65px] items-center px-6 text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">
          <span aria-hidden="true" className="absolute top-0 right-5 left-5 h-px bg-line" />
          Zatím tu není žádný profil. Připoj první účet tlačítkem vpravo nahoře.
        </p>
      )}
      <ul>
        {accounts.map((account) => (
          <li key={account.id}>
            <Link
              href={settingsHref(account)}
              className={clsx("group relative block h-[65px] rounded-[10px] transition-colors duration-200 hover:bg-bg", FOCUS)}
            >
              <span aria-hidden="true" className="absolute top-0 right-5 left-5 h-px bg-line" />
              <NetworkBadge network={account.network} size={33} className="absolute top-4 left-6" />
              <span className="absolute top-[21px] left-[71px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">
                {account.handle}
              </span>
              <span className="absolute top-[22px] left-[401px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-text">
                {NETWORK_LABEL[account.network]}
              </span>
              <span className="absolute top-[22px] left-[593px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-text">{account.access}</span>
              <AccountStatusChip status={account.status} className="absolute top-[18px] left-[839px]" />
              <span className="absolute top-[22px] left-[1054px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-text">{account.brand}</span>
              <span className="absolute top-[15px] left-[1215px] flex h-9 w-[108px] items-center justify-center rounded-[9px] bg-bg text-[13px] leading-[18px] font-bold tracking-[-0.005em] whitespace-pre text-text transition-colors duration-200 group-hover:bg-hint group-hover:text-primary">
                {"Spravovat  →"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="flex h-[59px] items-center gap-[10px] px-6 text-[14px] leading-[19px] tracking-[-0.01em] whitespace-nowrap">
        <span className="font-medium text-muted">Přístup kolegů k účtům nastavíš v sekci</span>
        <Link href="/nastaveni/uzivatele" className={clsx("rounded font-bold whitespace-pre text-primary hover:underline", FOCUS)}>
          {"Uživatelé a role  →"}
        </Link>
      </p>
    </div>
  );
}
