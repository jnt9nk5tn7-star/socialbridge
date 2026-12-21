"use client";

import { useState, useTransition } from "react";
import { MountainIcon, PlusIcon } from "@/components/icons";
import type { BrandWorkspace } from "@/lib/domain-settings";
import { Choice } from "./Choice";
import { LayersIcon } from "./icons";
import { Btn, Card } from "./parts";

export type Address = "ty" | "vy";
export type Tone = "friendly" | "factual" | "playful";

const ADDRESS: { value: Address; label: string }[] = [
  { value: "ty", label: "Tykání" },
  { value: "vy", label: "Vykání" },
];

const TONES: { value: Tone; label: string }[] = [
  { value: "friendly", label: "Přátelský" },
  { value: "factual", label: "Věcný" },
  { value: "playful", label: "Hravý" },
];

/** "Ukázka tónu": the sample sentence for every tone, informal and formal. */
const SAMPLES: Record<Tone, Record<Address, string>> = {
  friendly: {
    ty: "Ráno je u jezera největší klid. Které místo máš nejradši ty?",
    vy: "Ráno je u jezera největší klid. Které místo máte nejraději vy?",
  },
  factual: {
    ty: "K jezeru vede pěší trasa dlouhá 6 km. Ulož si ji na příští výlet.",
    vy: "K jezeru vede pěší trasa dlouhá 6 km. Uložte si ji na příští výlet.",
  },
  playful: {
    ty: "Budík na pátou? Za výhled na jezero to stojí. Půjdeš s námi?",
    vy: "Budík na pátou? Za výhled na jezero to stojí. Půjdete s námi?",
  },
};

const label = <T extends string>(options: { value: T; label: string }[], value: T) => options.find((o) => o.value === value)!.label;

/** "N12 / Profil značky": communication style with a live sample and the brand's networks. */
export function BrandProfile({
  brand,
  networks = "Instagram, Facebook, LinkedIn a TikTok",
  initial = { address: "ty", tone: "friendly" },
  save,
}: {
  brand: BrandWorkspace;
  networks?: string;
  initial?: { address: Address; tone: Tone };
  /** Live app: stores each change right away (a Server Function). */
  save?: (style: { address: Address; tone: Tone }) => Promise<{ error: string } | void>;
}) {
  const [address, setAddressState] = useState<Address>(initial.address);
  const [tone, setToneState] = useState<Tone>(initial.tone);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const store = (next: { address: Address; tone: Tone }) =>
    save &&
    start(async () => {
      setError(null);
      const result = await save(next);
      if (result?.error) setError(result.error);
    });
  const setAddress = (value: Address) => {
    setAddressState(value);
    store({ address: value, tone });
  };
  const setTone = (value: Tone) => {
    setToneState(value);
    store({ address, tone: value });
  };

  return (
    <div className="mt-[30px] flex gap-5">
      <Card className="h-[641px] w-[719px] shrink-0 px-6 pt-6">
        <div className="flex items-start">
          <span className="flex size-[78px] shrink-0 items-center justify-center rounded-[19px] bg-brand-tile text-[#ffb975]">
            <MountainIcon size={43} strokeWidth={1.54} />
          </span>
          <div className="ml-6 pt-2">
            <p className="text-[23px] leading-[32px] font-bold tracking-[-0.023em] text-ink">{brand.name}</p>
            <p className="mt-[7px] pl-px text-[16px] leading-[22px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
              {`${brand.language}    /    ${brand.timezone}`}
            </p>
          </div>
        </div>
        <div className="mt-[34px] h-px bg-line" />
        <h2 className="mt-[34px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Styl komunikace</h2>
        <p className="mt-[31px] text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-ink">Jak oslovujeme publikum?</p>
        <Choice compact label="Jak oslovujeme publikum?" className="mt-[14px]" options={ADDRESS} value={address} onChange={setAddress} />
        <p className="mt-[37px] text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-ink">Tón příspěvků</p>
        <Choice compact label="Tón příspěvků" className="mt-4" options={TONES} value={tone} onChange={setTone} />
        <div className="mt-[45px] h-px bg-line" />
        <p
          role={error ? "alert" : undefined}
          className={`mt-11 w-[644px] pl-px text-[16px] leading-[24px] font-medium tracking-[-0.01em] ${error ? "text-[var(--state-changes-fg)]" : "text-muted"}`}
        >
          {error ?? "Nastavení pomáhá týmu držet jednotný styl. Rozpracované texty se automaticky nepřepisují."}
        </p>
      </Card>

      <div className="flex flex-1 flex-col gap-5">
        <Card className="h-[393px] px-6 pt-6">
          <h2 className="-ml-px text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Jak bude znít příspěvek</h2>
          <p className="mt-[34px] flex h-[42px] items-center gap-[13px] tracking-[-0.01em] whitespace-nowrap" aria-live="polite">
            <span className="text-[15px] leading-[21px] font-bold text-primary">{label(TONES, tone)}</span>
            <span className="text-[14px] leading-[19px] font-semibold text-muted">/</span>
            <span className="text-[15px] leading-[21px] font-bold text-primary">{label(ADDRESS, address)}</span>
          </p>
          <div className="mt-[26px] h-[191px] w-[551px] rounded-[15px] bg-bg px-[23px] pt-[31px]">
            <p className="w-[496px] text-[23px] leading-[34px] font-semibold tracking-[-0.023em] text-text">{SAMPLES[tone][address]}</p>
          </div>
        </Card>
        <Card className="h-[228px] px-6 pt-[23px]">
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Sociální sítě značky</h2>
          <p className="mt-5 text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">{networks}</p>
          <div className="mt-[49px] flex gap-[15px]">
            <Btn href="/nastaveni/site" tone="outline" height={48} width={238} icon={<LayersIcon size={17} />}>
              Spravovat profily
            </Btn>
            <Btn href="/nastaveni/site/pripojit" tone="soft" height={48} width={250} icon={<PlusIcon size={17} />}>
              Připojit další profil
            </Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}
