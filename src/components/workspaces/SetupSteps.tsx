"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckIcon, PencilIcon } from "@/components/icons";
import { FOCUS } from "@/components/settings/parts";
import { newWorkspacePeople, newWorkspaceProfiles } from "@/lib/demo-settings";
import { Chip, CodeTile, NETWORK_NAME, ProfileIcon, WORKSPACES } from "./parts";
import { SetupShell, setupHref, type SetupState } from "./SetupShell";

const NAME_IDEAS = ["Sever Polsko", "Sever • PL", "Polský tým"];

/** "P02 / Název a země" */
export function NameStep({ initial }: { initial: SetupState }) {
  const [name, setName] = useState(initial.name);
  const state = { ...initial, name: name.trim() };
  return (
    <SetupShell
      step="nazev"
      state={state}
      title="Jak se bude prostor jmenovat?"
      subtitle="Zvol si vlastní název podle klienta, značky nebo trhu."
      next={{ label: "Vybrat profily", href: setupHref("/profily", state) }}
    >
      <div className="flex h-[89px] flex-col gap-[10px]">
        <label htmlFor="workspace-name" className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-text">
          Název prostoru
        </label>
        <div className="relative">
          <input
            id="workspace-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            className="h-[55px] w-full rounded-[12px] border border-line bg-bg pr-12 pl-[17px] text-[18px] leading-[25px] font-semibold tracking-[-0.01em] text-ink transition-colors outline-none focus-visible:border-primary"
          />
          <PencilIcon size={18} className="pointer-events-none absolute top-[18px] right-[17px] text-text" />
        </div>
      </div>
      <div className="flex h-[38px] items-center gap-[10px]">
        <span className="text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">Vyzkoušej</span>
        {NAME_IDEAS.map((idea) => (
          <button
            key={idea}
            type="button"
            onClick={() => setName(idea)}
            aria-pressed={name === idea}
            className={clsx(
              "h-[31px] rounded-[9px] bg-hint px-[10px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] text-primary transition-[filter] hover:brightness-[0.97]",
              FOCUS,
            )}
          >
            {idea}
          </button>
        ))}
      </div>
      <div className="flex h-[92px] flex-col gap-[10px]">
        <p className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-text">Země nebo trh</p>
        <div className="flex h-[57px] items-center gap-[15px] rounded-[12px] border border-line bg-bg px-[15px]">
          <CodeTile code="PL" tone="sand" size={34} radius={11} textClassName="text-[12px] leading-[17px] tracking-[-0.01em]" />
          <span className="text-[17px] leading-[23px] font-semibold tracking-[-0.01em] text-ink">Polsko</span>
          <span className="text-[16px] leading-[22px] font-medium tracking-[-0.01em] whitespace-pre text-muted">{"Varšava  ·  místní čas"}</span>
        </div>
      </div>
    </SetupShell>
  );
}

/** 28 px checkbox square of the profile and people rows. */
function Check({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "flex size-7 shrink-0 items-center justify-center rounded-[8px] border transition-colors duration-200",
        checked ? "border-primary bg-primary text-on-primary" : "border-line bg-paper",
      )}
    >
      {checked && <CheckIcon size={16} />}
    </span>
  );
}

function CheckRow({
  checked,
  onToggle,
  height,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  height: number;
  children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={onToggle}
        style={{ height }}
        className={clsx(
          "flex w-full items-center rounded-[14px] border border-line bg-bg pr-[19px] pl-[19px] text-left transition-colors duration-200 hover:border-primary/40",
          FOCUS,
        )}
      >
        {children}
        <Check checked={checked} />
      </button>
    </li>
  );
}

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** "P03 / Sociální profily" */
export function ProfilesStep({ initial }: { initial: SetupState }) {
  const [networks, setNetworks] = useState(initial.networks);
  const state = { ...initial, networks };
  const chosen = newWorkspaceProfiles.map((p) => p.network).filter((n) => networks.includes(n));
  return (
    <SetupShell
      step="profily"
      state={state}
      summaryNetworks={chosen}
      title="Které profily sem patří?"
      subtitle="Vyber profily pro polský tým. Ostatní zůstanou beze změny."
      next={{ label: "Pokračovat k lidem", href: setupHref("/lide", state) }}
    >
      <ul aria-label="Profily" className="flex flex-col gap-[18px]">
        {newWorkspaceProfiles.map((p) => (
          <CheckRow key={p.network} height={85} checked={networks.includes(p.network)} onToggle={() => setNetworks(toggle(networks, p.network))}>
            <ProfileIcon network={p.network} size={42} />
            <span className="ml-4 min-w-0 flex-1 tracking-[-0.01em]">
              <span className="block text-[18px] leading-[25px] font-bold text-ink">{p.name}</span>
              <span className="mt-[2px] block text-[15px] leading-[21px] font-medium text-muted">{NETWORK_NAME[p.network]}</span>
            </span>
            <Chip tone="paper" className="mr-[112px]">
              Polsko
            </Chip>
          </CheckRow>
        ))}
      </ul>
      <div className="flex h-[38px] items-center justify-between text-[16px] leading-[22px] tracking-[-0.01em]">
        <button
          type="button"
          onClick={() => setNetworks(newWorkspaceProfiles.map((p) => p.network))}
          className={clsx("rounded-[6px] font-bold text-primary hover:underline", FOCUS)}
        >
          Vybrat všechny
        </button>
        <button type="button" onClick={() => setNetworks([])} className={clsx("rounded-[6px] font-semibold text-muted hover:text-text", FOCUS)}>
          Zatím bez profilů
        </button>
      </div>
    </SetupShell>
  );
}

/** "P04 / Lidé a role" */
export function PeopleStep({ initial }: { initial: SetupState }) {
  const [people, setPeople] = useState(initial.people);
  const state = { ...initial, people };
  const chosen = newWorkspaceProfiles.map((p) => p.network).filter((n) => initial.networks.includes(n));
  const done = (invite: string[]) => {
    const query = new URLSearchParams({ nazev: state.name, profily: state.networks.join(",") });
    if (invite.length) query.set("lide", invite.join(","));
    return `${WORKSPACES}/sever-polsko?${query}`;
  };
  return (
    <SetupShell
      step="lide"
      state={state}
      summaryNetworks={chosen}
      title="Koho chceš přizvat?"
      subtitle="Pozvánku dostanou jen označení lidé. Role platí pouze v tomto prostoru."
      next={{ label: "Dokončit nastavení", href: done(people) }}
    >
      <ul aria-label="Lidé" className="flex flex-col gap-[18px]">
        {newWorkspacePeople.map((p) => (
          <CheckRow key={p.id} height={90} checked={people.includes(p.id)} onToggle={() => setPeople(toggle(people, p.id))}>
            <CodeTile code={p.initials} tone={p.tone} size={42} radius={12} textClassName="text-[15px] leading-[21px] tracking-[-0.01em]" />
            <span className="ml-4 min-w-0 flex-1 tracking-[-0.01em]">
              <span className="block text-[18px] leading-[25px] font-bold text-ink">{p.name}</span>
              <span className="mt-[2px] block text-[15px] leading-[21px] font-medium text-muted">{p.email}</span>
            </span>
            <span className="mr-[115px] flex w-[104px] justify-start">
              <Chip tone={p.tone}>{p.role}</Chip>
            </span>
          </CheckRow>
        ))}
      </ul>
      <div className="tracking-[-0.01em]">
        <p className="w-[660px] text-[16px] leading-[23px] font-medium text-text">
          Schvalovatel komentuje a schvaluje. Autor připravuje příspěvky. Ani jeden nemůže měnit tým nebo sociální profily.
        </p>
        <Link
          href={setupHref("/schvalovatel", state)}
          className={clsx("mt-[6px] inline-block rounded-[6px] text-[16px] leading-[22px] font-bold text-primary hover:underline", FOCUS)}
        >
          Prohlédnout přístup schvalovatele
        </Link>
        <Link
          href={done([])}
          className={clsx("mt-[34px] block w-fit rounded-[6px] text-[16px] leading-[22px] font-semibold text-muted hover:text-text", FOCUS)}
        >
          Dokončit bez pozvánek
        </Link>
      </div>
    </SetupShell>
  );
}
