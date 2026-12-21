"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { CheckIcon, TickCircleIcon } from "@/components/icons";
import type { Network } from "@/lib/domain";
import { INVITE_SCOPES, ROLE_LABEL, ROLE_SUMMARY, type InviteScope, type Role, type Tone } from "@/lib/domain-settings";
import { Choice } from "./Choice";
import { networkList } from "./format";
import { CompareIcon, InfoIcon, RightIcon, SendIcon, BackIcon } from "./icons";
import { AccessFields, INVITE_REVIEW, InviteeHeader, inviteHref, scopeLabel } from "./invite";
import { Btn, Card, Chip, Initials } from "./parts";

const ROLE_CHOICES: Role[] = ["author", "analyst", "approver", "publisher"];

type Person = { name: string; email: string; initials: string; tone?: Tone };

/**
 * Role and profiles on the left, the resulting access on the right: "N03 / Pozvat do týmu"
 * (mode "invite") and "N06 / Přístup člena" (mode "member", with "Pozastavit přístup").
 */
export function AccessForm({
  person,
  initial,
  mode,
  pauseHref,
  brand,
  live = false,
  save,
  networks,
}: {
  person: Person;
  initial: { role: Role; scope: InviteScope };
  mode: "invite" | "member";
  pauseHref?: string;
  brand: string;
  /** Live app: the invitee's name and address are typed in, the member's access is saved. */
  live?: boolean;
  save?: (input: { role: Role; scope: InviteScope }) => Promise<{ error: string } | void>;
  /** Live app: the workspace's connected networks; a profile choice shows only what is connected. */
  networks?: readonly Network[];
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initial.role);
  const [scope, setScope] = useState<InviteScope>(initial.scope);
  const [name, setName] = useState(live && mode === "invite" ? person.name : "");
  const [email, setEmail] = useState(live && mode === "invite" ? person.email : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const review = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Zadej platnou e-mailovou adresu.");
    router.push(inviteHref(INVITE_REVIEW, { role, scope, name: name.trim(), email: email.trim().toLowerCase() }, true));
  };
  const done = () =>
    start(async () => {
      setError(null);
      const result = await save?.({ role, scope });
      if (result?.error) setError(result.error);
    });

  return (
    <div className="mt-[29px] flex gap-[21px]">
      <Card className="h-[640px] min-w-0 flex-1 px-[26px] pt-6">
        <div className="-ml-px">
          {live && mode === "invite" ? (
            <div className="flex items-center gap-[18px]">
              <Initials
                initials={initialsFor(name, email)}
                tone="hint"
                size={54}
                textClassName="text-[19px] leading-[26px] tracking-[-0.023em]"
              />
              <div className="flex flex-1 flex-col gap-[3px] self-start">
                <input
                  aria-label="Jméno a příjmení"
                  placeholder="Jméno a příjmení"
                  autoComplete="off"
                  value={name}
                  maxLength={120}
                  onChange={(e) => setName(e.target.value)}
                  className="h-[26px] w-[520px] bg-transparent text-[19px] leading-[26px] font-bold tracking-[-0.023em] text-ink outline-none placeholder:text-muted focus-visible:underline"
                />
                <input
                  aria-label="E-mail"
                  type="email"
                  placeholder="e-mailová adresa"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  className="h-[21px] w-[520px] bg-transparent text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted outline-none placeholder:text-muted/70 focus-visible:underline"
                />
              </div>
            </div>
          ) : (
            <InviteeHeader person={person} />
          )}
        </div>
        <div aria-hidden="true" className="mt-6 -ml-px h-px w-full bg-line" />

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

        <h2 className="mt-[49px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">Profily značky {brand}</h2>
        <Choice
          label="Profily"
          className="mt-[18px]"
          value={scope}
          onChange={setScope}
          options={scopeOptions(networks, initial.scope)}
        />
        <p
          role={error ? "alert" : undefined}
          className={`mt-6 pl-px text-[15px] leading-[22px] font-medium tracking-[-0.01em] ${error ? "text-[var(--state-changes-fg)]" : "text-muted"}`}
        >
          {error ?? "Přístup k vybraným profilům se vztahuje pouze na tuto značku."}
        </p>

        <div aria-hidden="true" className="mt-[45px] h-px bg-line" />
        {mode === "invite" ? (
          <div className="mt-[43px] flex items-start justify-between">
            <Btn href="/nastaveni/uzivatele" tone="outline" height={43} width={130} icon={<BackIcon />}>
              Zrušit
            </Btn>
            {live ? (
              <Btn tone="primary" height={49} width={274} icon={<RightIcon />} onClick={review}>
                Zkontrolovat pozvánku
              </Btn>
            ) : (
              <Btn href={inviteHref(INVITE_REVIEW, { role, scope })} tone="primary" height={49} width={274} icon={<RightIcon />}>
                Zkontrolovat pozvánku
              </Btn>
            )}
          </div>
        ) : (
          <div className="mt-[43px] flex items-start justify-between pl-px">
            <Btn href={pauseHref} tone="danger-soft" height={48} width={224}>
              Pozastavit přístup
            </Btn>
            {save ? (
              <Btn tone="primary" height={48} width={191} icon={<CheckIcon size={17} />} onClick={done}>
                {pending ? "Ukládám…" : "Hotovo"}
              </Btn>
            ) : (
              <Btn href="/nastaveni/uzivatele" tone="primary" height={48} width={191} icon={<CheckIcon size={17} />}>
                Hotovo
              </Btn>
            )}
          </div>
        )}
      </Card>

      <div className="flex flex-1 flex-col gap-5">
        <Card className="h-[425px] px-[22px] pt-6">
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Výsledný přístup</h2>
          <div className="mt-[33px]">
            <AccessFields invitation={{ role, scope }} brand={brand} />
          </div>
          <div aria-hidden="true" className="mt-[42px] h-px bg-line" />
          <Chip tone="neutral" className="mt-[26px]" icon={<InfoIcon size={14} />}>
            Bez správy uživatelů
          </Chip>
        </Card>
        {mode === "invite" ? (
          <Note tone="hint" icon={<SendIcon size={22} />} title="Nejdřív kontrola">
            {live
              ? "Před odesláním ještě ověříš příjemce i rozsah přístupu. Pozvánka přijde e-mailem s odkazem do aplikace."
              : "Před odesláním ještě ověříš příjemce i rozsah přístupu. Tato ukázka používá modelovou adresu a žádný e-mail neodešle."}
          </Note>
        ) : (
          <Note tone="mint" icon={<TickCircleIcon size={22} />} title={live ? "Změny uložíš tlačítkem Hotovo" : "Změny se ukládají průběžně"}>
            Změna role neovlivní hotové příspěvky. U rozpracovaného obsahu vždy zkontroluj, komu je přidělený.
          </Note>
        )}
      </div>
    </div>
  );
}

function initialsFor(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (email.trim()[0] ?? "?").toUpperCase();
}

/** 195 px tinted note under the summary ("Nejdřív kontrola", "Změny se ukládají průběžně"). */
function Note({ tone, icon, title, children }: { tone: "hint" | "mint"; icon: ReactNode; title: string; children: ReactNode }) {
  const color = tone === "hint" ? "bg-hint text-primary" : "bg-mint text-green";
  return (
    <div className={`h-[195px] rounded-[17px] px-6 pt-[23px] ${color}`}>
      <div className="flex items-center gap-3">
        <span className="-ml-px flex">{icon}</span>
        <h2 className="text-[17px] leading-[23px] font-bold tracking-[-0.01em]">{title}</h2>
      </div>
      <p className="mt-[31px] w-[424px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">{children}</p>
    </div>
  );
}

/** "Všechny profily" and the groups that have a connected profile (the current choice stays offered). */
function scopeOptions(networks: readonly Network[] | undefined, current: InviteScope) {
  return (Object.keys(INVITE_SCOPES) as InviteScope[]).flatMap((value) => {
    const group: readonly Network[] = INVITE_SCOPES[value];
    if (!networks || value === "vse") return [{ value, label: scopeLabel(value) }];
    const connected = group.filter((n) => networks.includes(n));
    if (!connected.length) return value === current ? [{ value, label: scopeLabel(value) }] : [];
    return [{ value, label: networkList([...connected]) }];
  });
}
