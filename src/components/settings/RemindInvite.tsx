"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { BackIcon, SendIcon } from "./icons";
import { Btn, Chip } from "./parts";

/** "Připomenout pozvánku" on N05: once pressed, a confirmation chip and the way back to the team. */
export function RemindInvite({ cancelHref }: { cancelHref: string }) {
  const [reminded, setReminded] = useState(false);
  return (
    <>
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
          <Btn tone="primary" height={50} icon={<SendIcon size={17} />} onClick={() => setReminded(true)}>
            Připomenout pozvánku
          </Btn>
        )}
        <Btn href={cancelHref} tone="danger-soft" height={47}>
          Zrušit pozvánku
        </Btn>
      </div>
    </>
  );
}
