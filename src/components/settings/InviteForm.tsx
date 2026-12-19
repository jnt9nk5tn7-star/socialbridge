"use client";

import { useState } from "react";
import { INVITE_SCOPES, ROLE_LABEL, ROLE_SUMMARY, type Invitation, type InviteScope, type Role } from "@/lib/domain-settings";
import { demoBrand } from "@/lib/demo-settings";
import { Choice } from "./Choice";
import { CompareIcon, InfoIcon, RightIcon, SendIcon, BackIcon } from "./icons";
import { AccessFields, INVITE_REVIEW, InviteeHeader, inviteHref, scopeLabel } from "./invite";
import { Btn, Card, Chip } from "./parts";

const ROLE_CHOICES: Role[] = ["author", "analyst", "approver", "publisher"];

/** "N03 / Pozvat do týmu": role and profiles on the left, the resulting access on the right. */
export function InviteForm({ initial }: { initial: Invitation }) {
  const [role, setRole] = useState<Role>(initial.role);
  const [scope, setScope] = useState<InviteScope>(initial.scope);

  return (
    <div className="mt-[29px] flex gap-[21px]">
      <Card className="h-[640px] w-[843px] shrink-0 px-[26px] pt-6">
        <div className="-ml-px">
          <InviteeHeader invitation={initial} />
        </div>
        <div aria-hidden="true" className="mt-6 -ml-px h-px w-[789px] bg-line" />

        <div className="mt-[18px] flex h-[39px] items-center justify-between">
          <h2 className="mt-1 text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">Role</h2>
          <Btn href="/nastaveni/uzivatele/role" tone="ghost" height={39} width={165} className="-mr-[11px]" icon={<CompareIcon />}>
            Porovnat role
          </Btn>
        </div>
        <Choice
          label="Role"
          className="mt-[17px]"
          value={role}
          onChange={setRole}
          options={ROLE_CHOICES.map((value) => ({ value, label: ROLE_LABEL[value] }))}
        />
        <p className="mt-[21px] pl-px text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-muted">{ROLE_SUMMARY[role]}</p>

        <h2 className="mt-[49px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">Profily značky {demoBrand.name}</h2>
        <Choice
          label="Profily"
          className="mt-[18px]"
          value={scope}
          onChange={setScope}
          options={(Object.keys(INVITE_SCOPES) as InviteScope[]).map((value) => ({ value, label: scopeLabel(value) }))}
        />
        <p className="mt-6 pl-px text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
          Přístup k vybraným profilům se vztahuje pouze na tuto značku.
        </p>

        <div aria-hidden="true" className="mt-[45px] h-px bg-line" />
        <div className="mt-[43px] flex items-start justify-between">
          <Btn href="/nastaveni/uzivatele" tone="outline" height={43} width={130} icon={<BackIcon />}>
            Zrušit
          </Btn>
          <Btn href={inviteHref(INVITE_REVIEW, { role, scope })} tone="primary" height={49} width={274} icon={<RightIcon />}>
            Zkontrolovat pozvánku
          </Btn>
        </div>
      </Card>

      <div className="flex flex-1 flex-col gap-5">
        <Card className="h-[425px] px-[22px] pt-6">
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Výsledný přístup</h2>
          <div className="mt-[33px]">
            <AccessFields invitation={{ role, scope }} />
          </div>
          <div aria-hidden="true" className="mt-[42px] h-px bg-line" />
          <Chip tone="neutral" className="mt-[26px]" icon={<InfoIcon size={14} />}>
            Bez správy uživatelů
          </Chip>
        </Card>
        <div className="h-[195px] rounded-[17px] bg-hint px-6 pt-[23px]">
          <div className="flex items-center gap-3">
            <SendIcon size={22} className="ml-[-1px] text-primary" />
            <h2 className="text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-primary">Nejdřív kontrola</h2>
          </div>
          <p className="mt-[31px] w-[424px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">
            Před odesláním ještě ověříš příjemce i rozsah přístupu. Tato ukázka používá modelovou adresu a žádný e-mail neodešle.
          </p>
        </div>
      </div>
    </div>
  );
}
