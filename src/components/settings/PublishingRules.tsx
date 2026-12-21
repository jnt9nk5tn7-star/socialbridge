"use client";

import clsx from "clsx";
import { useState, useTransition } from "react";
import { ClockIcon } from "@/components/icons";
import { Choice, Toggle } from "./Choice";
import { RightIcon } from "./icons";
import { Btn, Card } from "./parts";

/** The live app's first rule (workspaces.requires_approval); the prototype does not show it. */
const REQUIRED = {
  key: "required",
  title: "Schválení před vydáním",
  text: "Příspěvek se naplánuje až po souhlasu schvalovatele. Vlastník a správci ho mohou naplánovat i bez schválení.",
  on: true,
};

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
export type PublishingState = { rules: Record<string, boolean>; deadline: string; remind: string };

export function PublishingRules({
  initial,
  save,
  example = "Podívej se, jak se doporučení liší pro konkrétní varianty příspěvku Noc pod hvězdami.",
}: {
  initial?: PublishingState;
  /** Live app: stores each change right away (a Server Function). */
  save?: (state: PublishingState) => Promise<{ error: string } | void>;
  example?: string;
}) {
  const live = Boolean(save || initial);
  // Recommended times are not computed yet: the live app does not offer the rule or the link.
  const shown = live ? [REQUIRED, ...RULES.filter((r) => r.key !== "hint")] : RULES;
  const readOnly = live && !save;
  const [rules, setRulesState] = useState<Record<string, boolean>>(() => initial?.rules ?? Object.fromEntries(RULES.map((r) => [r.key, r.on])));
  const [deadline, setDeadlineState] = useState(initial?.deadline ?? "12");
  const [remind, setRemindState] = useState(initial?.remind ?? "1");
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const store = (next: PublishingState) =>
    save &&
    start(async () => {
      setError(null);
      const result = await save(next);
      if (result?.error) setError(result.error);
    });
  const setRules = (update: (r: Record<string, boolean>) => Record<string, boolean>) => {
    const next = update(rules);
    setRulesState(next);
    store({ rules: next, deadline, remind });
  };
  const setDeadline = (value: string) => {
    setDeadlineState(value);
    store({ rules, deadline: value, remind });
  };
  const setRemind = (value: string) => {
    setRemindState(value);
    store({ rules, deadline, remind: value });
  };

  return (
    <fieldset disabled={readOnly} className="mt-[30px] flex min-w-0 gap-5">
      <legend className="sr-only">Pravidla schvalování a publikace</legend>
      <Card className={clsx("w-[757px] shrink-0 px-[23px] pt-[21px]", live ? "pb-2" : "h-[644px]")}>
        <h2 className="pl-px text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Pravidla pro tým</h2>
        {readOnly && <p className="mt-2 text-[14px] leading-[20px] font-semibold text-muted">Pravidla mění vlastník nebo správce prostoru.</p>}
        <ul className="mt-[24px]">
          {shown.map((rule) => (
            <li key={rule.key} className="relative h-[108px] border-t border-line pt-5 pl-px">
              <p className="text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">{rule.title}</p>
              <p className="mt-[10px] w-[603px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">{rule.text}</p>
              <Toggle
                label={rule.title}
                checked={rules[rule.key] ?? rule.on}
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
          <p
            role={error ? "alert" : undefined}
            className={`mt-[27px] w-[511px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] ${error ? "text-[var(--state-changes-fg)]" : "text-muted"}`}
          >
            {error ?? "Pokud připomínka vychází do minulosti, upozornění dorazí při předání ke schválení."}
          </p>
        </Card>
        <div className={clsx("h-[198px] rounded-[17px] bg-hint px-6 pt-[22px]", live && "hidden")}>
          <div className="flex items-center gap-[11px]">
            <ClockIcon size={23} className="text-primary" />
            <h2 className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-primary">Kdy publikovat?</h2>
          </div>
          <p className="mt-4 w-[514px] pl-px text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">
            {example}
          </p>
          <Btn href="/prispevky/novy/terminy" tone="outline" width={287} className="mt-[25px] ml-px" icon={<RightIcon />}>
            {save || initial ? "Doporučené časy" : "Ukázka doporučených časů"}
          </Btn>
        </div>
      </div>
    </fieldset>
  );
}
