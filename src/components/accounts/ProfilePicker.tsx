import clsx from "clsx";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn, Card, FOCUS, TONE } from "@/components/settings/parts";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import type { ProfileCandidate } from "@/lib/domain-settings";
import { ACCOUNTS, CONNECT } from "./parts";

/** "Účty na síti" of S03–S06: profiles to pick from, and the one already connected. */
export function ProfilePicker({
  network,
  brand,
  candidates,
  current,
  hrefFor,
}: {
  network: Network;
  brand: string;
  candidates: ProfileCandidate[];
  current?: { handle: string };
  hrefFor: (candidate: ProfileCandidate) => string;
}) {
  return (
    <Card className="relative h-[615px] min-w-0 flex-1">
      <NetworkBadge network={network} size={45} className="absolute top-[29px] left-[27px]" />
      <h2 className="absolute top-[33px] left-[87px] text-[25px] leading-[34px] font-bold tracking-[-0.023em] text-ink">{NETWORK_LABEL[network]}</h2>
      <p className="absolute top-[99px] left-[27px] text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
        {candidates.length ? `Vyber jeden profil pro značku ${brand}.` : "Na tomhle účtu není žádný další firemní profil k připojení."}
      </p>
      <ul className="absolute top-[160px] left-[26px] right-[26px] flex flex-col gap-4">
        {candidates.slice(0, current ? 2 : 3).map((candidate) => (
          <li key={candidate.id}>
            <Link
              href={hrefFor(candidate)}
              className={clsx("group relative block h-[95px] rounded-[14px] border border-line bg-paper transition-colors duration-200 hover:border-[var(--choice-border)]", FOCUS)}
            >
              <span
                aria-hidden="true"
                className={clsx("absolute top-[19px] left-4 flex size-[53px] items-center justify-center rounded-[17px] text-[18px] leading-[25px] font-extrabold tracking-[-0.023em]", TONE[candidate.tone])}
              >
                {candidate.initials}
              </span>
              <span className="absolute top-[17px] left-[88px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{candidate.name}</span>
              <span className="absolute top-[49px] left-[88px] text-[14px] leading-[19px] font-medium tracking-[-0.01em] whitespace-pre text-muted">{candidate.detail}</span>
              <span className="absolute top-[23px] left-[650px] flex h-11 w-[125px] items-center justify-center rounded-[11px] bg-hint text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre text-primary transition-[filter] duration-200 group-hover:brightness-[0.97]">
                {"Vybrat   →"}
              </span>
            </Link>
          </li>
        ))}
        {current && (
          <li className="relative h-[95px] rounded-[14px] bg-bg">
            <NetworkBadge network={network} size={41} className="absolute top-[26px] left-[23px]" />
            <span className="absolute top-[19px] left-[90px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-text">{current.handle}</span>
            <span className="absolute top-[51px] left-[90px] text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">Hlavní profil značky</span>
            <span className="absolute top-[34px] left-[647px] inline-flex h-7 w-[132px] items-center justify-center gap-[7px] rounded-[9px] text-[13px] leading-[18px] font-bold tracking-[-0.005em] text-muted">
              <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
              Už připojeno
            </span>
          </li>
        )}
      </ul>
      <div className="absolute top-[514px] left-[27px] right-[27px] h-px bg-line" />
      <Btn href={CONNECT} tone="outline-bold" height={46} width={210} className="absolute top-[539px] left-[26px]">
        <span className="whitespace-pre">{"←   Vybrat jinou síť"}</span>
      </Btn>
    </Card>
  );
}

/** "Ověření identity": the note beside the profile list. */
export function ProfileAside({
  network,
  note = "Účty v tomto seznamu jsou ukázkové. Přihlášení k sociální síti se neprovede.",
  safety = "V ostrém provozu proběhne přihlášení přímo u poskytovatele. V Social Bridge vybereš jen profil a rozsah přístupu.",
}: {
  network: Network;
  note?: string;
  safety?: string;
}) {
  return (
    <Card className="relative h-[615px] flex-1">
      <h2 className="absolute top-[27px] left-[25px] text-[21px] leading-[29px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
        {`Přístup přes ${NETWORK_LABEL[network]}`}
      </h2>
      <p className="absolute top-[86px] left-[25px] w-[408px] text-[16px] leading-[25px] font-medium tracking-[-0.01em] text-text">
        {note}
      </p>
      <div className="absolute top-[205px] left-[25px] h-[167px] w-[418px] rounded-[14px] bg-mint px-[18px] pt-[19px] leading-[23px] tracking-[-0.01em]">
        <p className="text-[17px] font-bold text-green">Heslo zůstává u sítě</p>
        <p className="mt-4 w-[376px] text-[15px] font-medium text-text">
          {safety}
        </p>
      </div>
      <p className="absolute top-[426px] left-[25px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">Chybí ti profil?</p>
      <p className="absolute top-[466px] left-[25px] w-[407px] text-[15px] leading-[23px] font-medium tracking-[-0.01em] text-text">
        Nejdřív ověř, jestli máš oprávnění spravovat správný účet nebo firemní stránku.
      </p>
      <Btn href={ACCOUNTS} tone="outline-bold" height={43} width={419} className="absolute top-[541px] left-[25px]">
        Zpět na přehled účtů
      </Btn>
    </Card>
  );
}
