"use client";

import { useState, useTransition } from "react";
import { CheckIcon } from "@/components/icons";
import { BackIcon, SendIcon } from "./icons";
import { Btn, Chip } from "./parts";

/** "Připomenout pozvánku" on N05: once pressed, a confirmation chip and the way back to the team. */
export function RemindInvite({
  cancelHref,
  remind,
}: {
  cancelHref: string;
  /** Live app: sends the e-mail again (a Server Function). */
  remind?: () => Promise<{ error: string } | void>;
}) {
  const [reminded, setReminded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const press = () => {
    if (!remind) return setReminded(true);
    start(async () => {
      setError(null);
      const result = await remind();
      if (result?.error) setError(result.error);
      else setReminded(true);
    });
  };
  return (
    <>
      {error && (
        <Chip tone="danger" className="absolute top-[324px] left-6">
          {error}
        </Chip>
      )}
      {reminded && (
        <Chip tone="mint" className="absolute top-[324px] left-6" icon={<CheckIcon size={14} />}>
          Pozvánka byla připomenuta
        </Chip>
      )}
      <div className="absolute top-[472px] left-6 flex w-[513px] flex-col gap-5">
        {reminded ? (
          <Btn href="/nastaveni/uzivatele" tone="primary" height={50} icon={<BackIcon />}>
            Zpět k uživatelům
          </Btn>
        ) : (
          <Btn tone="primary" height={50} icon={<SendIcon size={17} />} onClick={press}>
            {pending ? "Odesílám…" : "Připomenout pozvánku"}
          </Btn>
        )}
        <Btn href={cancelHref} tone="danger-soft" height={47}>
          Zrušit pozvánku
        </Btn>
      </div>
    </>
  );
}
