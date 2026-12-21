"use client";

import { useState, useTransition, type ReactNode } from "react";
import { ChartIcon, ClockIcon, TickCircleIcon } from "@/components/icons";
import { Toggle } from "./Choice";
import { ChatIcon, CompareIcon, InfoIcon } from "./icons";
import { Btn, Card } from "./parts";

type Event = { key: string; title: string; text: string; icon: ReactNode; app: boolean; mail: boolean };

const EVENTS: Event[] = [
  { key: "approval", title: "Čeká na moje schválení", text: "Kolega přiřadí příspěvek ke kontrole nebo doplní novou verzi.", icon: <TickCircleIcon size={22} />, app: true, mail: true },
  { key: "comments", title: "Komentáře a zmínky", text: "Někdo zmíní tvoje jméno nebo odpoví na tvoji poznámku.", icon: <ChatIcon size={22} />, app: true, mail: false },
  { key: "failed", title: "Vydání se nezdařilo", text: "Naplánovaná varianta se neobjevila na síti a vyžaduje kontrolu.", icon: <InfoIcon size={22} />, app: true, mail: true },
  { key: "accounts", title: "Připojení účtu", text: "Značka potřebuje obnovit přístup k některému z profilů.", icon: <CompareIcon size={22} />, app: true, mail: false },
  { key: "weekly", title: "Týdenní výsledky", text: "Pondělní shrnutí výsledků a plán obsahu na další týden.", icon: <ChartIcon size={22} />, app: true, mail: true },
];

type Channel = "app" | "mail";

/** "N11 / Moje upozornění": per-event switches for the app and e-mail, plus the review reminder. */
export type NotificationState = Record<string, { app: boolean; mail: boolean }>;

export function NotificationSettings({
  initial,
  save,
  reminder = "1 hodinu předem",
}: {
  initial?: NotificationState | null;
  /** Live app: stores each change right away (a Server Function). */
  save?: (state: NotificationState) => Promise<{ error: string } | void>;
  /** The review reminder of the workspace ("1 hodinu předem"). */
  reminder?: string;
}) {
  const [state, setState] = useState<NotificationState>(() => ({
    ...Object.fromEntries(EVENTS.map((e) => [e.key, { app: e.app, mail: e.mail }])),
    ...(initial ?? {}),
  }));
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const set = (key: string, channel: Channel, on: boolean) => {
    const next = { ...state, [key]: { ...state[key], [channel]: on } };
    setState(next);
    if (save)
      start(async () => {
        setError(null);
        const result = await save(next);
        if (result?.error) setError(result.error);
      });
  };

  return (
    <div className="mt-[30px]">
      <Card className="relative h-[526px]">
        <h2 className="absolute top-[19px] left-[23px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Události</h2>
        <p className="absolute top-[23px] left-[914px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">V aplikaci</p>
        <p className="absolute top-[23px] left-[1153px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">E-mailem</p>
        <ul className="absolute top-[67px] right-[23px] left-[22px]">
          {EVENTS.map((event) => (
            <li key={event.key} className="relative h-[90px] border-t border-line">
              <span className="absolute top-[22px] left-px flex size-[43px] items-center justify-center rounded-[12px] bg-bg text-primary">
                {event.icon}
              </span>
              <p className="absolute top-4 left-[60px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">{event.title}</p>
              <p className="absolute top-[47px] left-[60px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted">{event.text}</p>
              <Toggle
                label={`${event.title} v aplikaci`}
                checked={state[event.key].app}
                onChange={(on) => set(event.key, "app", on)}
                className="absolute top-[29px] left-[902px]"
              />
              <Toggle
                label={`${event.title} e-mailem`}
                checked={state[event.key].mail}
                onChange={(on) => set(event.key, "mail", on)}
                className="absolute top-[29px] left-[1143px]"
              />
            </li>
          ))}
        </ul>
      </Card>

      <div className="relative mt-[19px] h-[97px] rounded-[15px] bg-hint">
        <ClockIcon size={23} className="absolute top-[35px] left-[23px] text-primary" />
        <p className="absolute top-[19px] left-[61px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">Připomínka před termínem schválení</p>
        <p className="absolute top-[50px] left-[61px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-text">{error ?? reminder}</p>
        <Btn href="/nastaveni/publikovani" tone="outline" width={197} icon={<ClockIcon size={17} />} className="absolute top-[26px] right-[26px]">
          Změnit předstih
        </Btn>
      </div>
    </div>
  );
}
