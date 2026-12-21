"use client";

import { useState } from "react";
import { ClockIcon } from "@/components/icons";
import { Choice, Toggle } from "./Choice";
import { RightIcon } from "./icons";
import { Btn, Card } from "./parts";

const RULES = [
  { key: "batch", title: "Schvalování po sítích", text: "Každá varianta může dostat samostatné rozhodnutí.", on: true },
  { key: "recheck", title: "Nová kontrola po úpravě", text: "Změna textu, média nebo času vyžádá nový souhlas.", on: true },
  { key: "manual", title: "Potvrzení ručního vydání", text: "Připomínka sama neznamená, že je příspěvek venku.", on: true },
  { key: "hint", title: "Doporučit termín", text: "Při plánování nabídnout vhodný čas zvlášť pro každou síť.", on: true },
  { key: "escalate", title: "Připomenout zpoždění správci", text: "Správce dostane zprávu, když uplyne termín pro schválení.", on: false },
];

const DEADLINES = [
  { value: "4", label: "4 hodiny" },
  { value: "12", label: "12 hodin" },
  { value: "24", label: "24 hodin" },
];

const REMINDERS = [
  { value: "1", label: "1 hodinu předem" },
  { value: "4", label: "4 hodiny předem" },
  { value: "24", label: "Den předem" },
];

/** "N10 / Schvalování a publikace": team rules with switches, review deadlines and the time hint. */
export function PublishingRules() {
  const [rules, setRules] = useState<Record<string, boolean>>(() => Object.fromEntries(RULES.map((r) => [r.key, r.on])));
  const [deadline, setDeadline] = useState("12");
  const [remind, setRemind] = useState("1");

  return (
    <div className="mt-[30px] flex gap-5">
      <Card className="h-[644px] w-[757px] shrink-0 px-[23px] pt-[21px]">
        <h2 className="pl-px text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Pravidla pro tým</h2>
        <ul className="mt-[24px]">
          {RULES.map((rule) => (
            <li key={rule.key} className="relative h-[108px] border-t border-line pt-5 pl-px">
              <p className="text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">{rule.title}</p>
              <p className="mt-[10px] w-[603px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">{rule.text}</p>
              <Toggle
                label={rule.title}
                checked={rules[rule.key]}
                onChange={(on) => setRules((r) => ({ ...r, [rule.key]: on }))}
                className="absolute top-[36px] right-[5px]"
              />
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex flex-1 flex-col gap-[21px]">
        <Card className="h-[425px] px-[23px] pt-[21px]">
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Termíny kontroly</h2>
          <p className="mt-[41px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">Schválit nejpozději před vydáním</p>
          <Choice small label="Schválit nejpozději před vydáním" className="mt-5" options={DEADLINES} value={deadline} onChange={setDeadline} />
          <p className="mt-[38px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">Připomenout před koncem kontroly</p>
          <Choice small label="Připomenout před koncem kontroly" className="mt-5" options={REMINDERS} value={remind} onChange={setRemind} />
          <p className="mt-[27px] w-[511px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
            Pokud připomínka vychází do minulosti, upozornění dorazí při předání ke schválení.
          </p>
        </Card>
        <div className="h-[198px] rounded-[17px] bg-hint px-6 pt-[22px]">
          <div className="flex items-center gap-[11px]">
            <ClockIcon size={23} className="text-primary" />
            <h2 className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-primary">Kdy publikovat?</h2>
          </div>
          <p className="mt-4 w-[514px] pl-px text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">
            Podívej se, jak se doporučení liší pro konkrétní varianty příspěvku Noc pod hvězdami.
          </p>
          <Btn href="/prispevky/novy/terminy" tone="outline" width={287} className="mt-[25px] ml-px" icon={<RightIcon />}>
            Ukázka doporučených časů
          </Btn>
        </div>
      </div>
    </div>
  );
}
