import type { ReactNode } from "react";
import { TickCircleIcon } from "@/components/icons";
import type { TeamMember } from "@/lib/domain-settings";
import { AccessFields, InviteeHeader, scopeOf } from "./invite";
import { BackIcon, InfoIcon } from "./icons";
import { Btn, Card, Chip, PageHeader, SettingsTabs } from "./parts";
import { ActionButton } from "./ActionButton";

/**
 * "N08 / Pozastavit přístup" and "N09 / Pozastavený účet": the member's access on the left,
 * what the change means and the confirmation on the right.
 */
export function MemberStatusPage({
  member,
  action,
  brand,
  run,
}: {
  member: TeamMember;
  action: "pause" | "resume";
  brand: string;
  /** Live app: pauses or resumes the access (a Server Function that returns to the team). */
  run?: () => Promise<{ error: string } | void>;
}) {
  const pause = action === "pause";
  const points = pause
    ? [
        "Přihlášení do tohoto pracovního prostoru se ihned zablokuje.",
        "Historie, komentáře a autorství příspěvků zůstanou v týmu.",
        "Zkontroluj čekající úkoly a přiřaď je kolegovi.",
      ]
    : [
        `Přístup do značky ${brand} se obnoví.`,
        "Platí stejná role a profily jako před pozastavením.",
        "Oprávnění můžeš po obnovení kdykoliv změnit.",
      ];
  const icon: ReactNode = pause ? (
    <InfoIcon size={20} className="shrink-0 text-[var(--state-changes-fg)]" />
  ) : (
    <TickCircleIcon size={20} className="shrink-0 text-green" />
  );

  return (
    <>
      <PageHeader
        title={pause ? "Pozastavit přístup?" : "Obnovit přístup?"}
        subtitle={`${brand}   /   Správa přístupu člena týmu`}
        back="/nastaveni/uzivatele"
      />
      <SettingsTabs active="uzivatele" />
      <div className="mt-[30px] flex gap-5">
        <Card className="h-[627px] w-[711px] shrink-0 px-[22px] pt-6">
          <div className="pl-[3px]">
            <InviteeHeader person={member} />
          </div>
          <div aria-hidden="true" className="mt-6 ml-[3px] h-px w-[657px] bg-line" />
          <div className="mt-[50px]">
            <AccessFields invitation={{ role: member.role, scope: scopeOf(member.networks) }} brand={brand} />
          </div>
          <div aria-hidden="true" className="mt-[59px] h-px bg-line" />
          <p className="mt-8 text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">Současný stav</p>
          <Chip tone={pause ? "mint" : "danger"} className="mt-[18px]">
            {pause ? "Aktivní" : "Pozastaveno"}
          </Chip>
        </Card>
        <Card className="relative h-[627px] flex-1 px-[23px] pt-[25px]">
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">
            {pause ? "Co se změní" : "Návrat k původním oprávněním"}
          </h2>
          <ul className="mt-[48px] flex flex-col gap-[76px]">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-[14px]">
                <span className="mt-1 flex">{icon}</span>
                <span className="w-[507px] text-[17px] leading-[26px] font-medium tracking-[-0.01em] text-text">{point}</span>
              </li>
            ))}
          </ul>
          <div className="absolute top-[456px] left-[23px] flex w-[563px] flex-col gap-5">
            {run ? (
              <ActionButton action={run} tone={pause ? "danger" : "primary"} height={52}>
                {pause ? "Pozastavit přístup" : "Obnovit přístup"}
              </ActionButton>
            ) : pause ? (
              <Btn href={`/nastaveni/uzivatele?pozastaven=${member.id}`} tone="danger" height={52}>
                Pozastavit přístup
              </Btn>
            ) : (
              <Btn href="/nastaveni/uzivatele" tone="primary" height={52}>
                Obnovit přístup
              </Btn>
            )}
            <Btn href={pause ? `/nastaveni/uzivatele/${member.id}` : "/nastaveni/uzivatele"} tone="outline" height={48} icon={<BackIcon />}>
              Zrušit
            </Btn>
          </div>
        </Card>
      </div>
    </>
  );
}
