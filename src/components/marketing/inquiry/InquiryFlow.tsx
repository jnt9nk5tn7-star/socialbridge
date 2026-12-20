"use client";

import clsx from "clsx";
import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { submitInquiry } from "@/app/(marketing)/poptavka/actions";
import { Arrow } from "../primitives";
import {
  PROFILE_OPTIONS,
  TEAM_OPTIONS,
  profilesLabel,
  teamLabel,
  type InquiryInput,
  type ProfileCount,
  type TeamSize,
} from "./options";

/*
 * Nezávazná poptávka (Figma 20–23 desktop, M08–M08d mobile).
 * Rozsah → Kontakt → Kontrola → Hotovo. The prototype lets visitors pick one of
 * two fictional contacts (24 / M08b); here the contact card holds real inputs.
 */

type Step = 0 | 1 | 2 | 3;
const STEPS = ["Rozsah", "Kontakt", "Kontrola", "Hotovo"] as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const btn =
  "group flex items-center justify-center gap-3 rounded-[11px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap transition-[background-color,opacity,transform,translate,box-shadow] duration-200 ease-out";
const lift = "enabled:hover:-translate-y-1 enabled:hover:shadow-web-lift [&:is(a)]:hover:-translate-y-1 [&:is(a)]:hover:shadow-web-lift motion-reduce:hover:translate-y-0";
const primaryBtn = clsx(btn, focus, lift, "bg-primary text-on-primary enabled:hover:bg-web-primary-shade [&:is(a)]:hover:bg-web-primary-shade disabled:cursor-progress disabled:opacity-80");
const outlineBtn = clsx(btn, focus, lift, "border border-line bg-paper text-text hover:bg-hint");
const hintBtn = clsx(btn, focus, "bg-hint text-primary hover:brightness-[0.98]");

const LEFT: Record<Step, { title: [string, string]; body: string }> = {
  0: {
    title: ["Nabídka pro", "váš tým."],
    body: "Cena ročního předplatného je na vyžádání. Pro začátek stačí odhad velikosti týmu a počtu spravovaných profilů.",
  },
  1: {
    title: ["Komu nabídku", "připravíme?"],
    body: "Účet si zakládat nemusíte. Stačí kontakt, na který vám nabídku pošleme.",
  },
  2: {
    title: ["Je vše", "v pořádku?"],
    body: "Před odesláním zkontrolujte rozsah předplatného a kontaktní údaje. Poptávka je nezávazná.",
  },
  3: {
    title: ["Děkujeme,", "ozveme se."],
    body: "Poptávku jsme přijali. Nevznikla vám tím žádná objednávka ani předplatné.",
  },
};

const MOBILE: Record<Step, { eyebrow: string; title: string; body: string }> = {
  0: {
    eyebrow: "Nezávazná poptávka",
    title: "Nabídka pro váš tým.",
    body: "Cena ročního předplatného je na vyžádání. Stačí odhad, registraci nepotřebujete.",
  },
  1: {
    eyebrow: "Nezávazná poptávka",
    title: "Komu nabídku připravíme?",
    body: "Vlastní účet nepotřebujete. Stačí kontakt, na který nabídku pošleme.",
  },
  2: {
    eyebrow: "Nezávazná poptávka",
    title: "Je vše v pořádku?",
    body: "Zkontrolujte rozsah a kontaktní údaje. Cenu ročního předplatného získáte na vyžádání.",
  },
  3: {
    eyebrow: "Poptávka odeslána",
    title: "Poptávka je odeslaná.",
    body: "Nevznikla vám žádná objednávka ani předplatné. Nabídku pošleme e-mailem.",
  },
};

const FOOTNOTE = "Údaje použijeme jen pro přípravu nabídky.";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InquiryFlow() {
  const [step, setStep] = useState<Step>(0);
  const [data, setData] = useState<InquiryInput>({ teamSize: null, profiles: null, name: "", email: "", organization: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const go = (next: Step) => {
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const toContact = () => {
    if (!data.teamSize || !data.profiles) return setError("Vyberte velikost týmu a počet profilů.");
    go(1);
  };
  const toReview = () => {
    if (!data.name.trim() || !data.organization.trim()) return setError("Doplňte jméno a organizaci.");
    if (!EMAIL.test(data.email.trim())) return setError("Zadejte platný pracovní e-mail.");
    go(2);
  };
  const send = () =>
    startTransition(async () => {
      setError(null);
      const result = await submitInquiry(data);
      if (result.ok) go(3);
      else setError(result.message);
    });

  const set = <K extends keyof InquiryInput>(key: K, value: InquiryInput[K]) => {
    setError(null);
    setData((d) => ({ ...d, [key]: value }));
  };

  const panel = (mobile: boolean) => {
    switch (step) {
      case 0:
        return <ScopeStep mobile={mobile} data={data} set={set} error={error} onNext={toContact} />;
      case 1:
        return <ContactStep mobile={mobile} data={data} set={set} error={error} onBack={() => go(0)} onNext={toReview} />;
      case 2:
        return <ReviewStep mobile={mobile} data={data} error={error} pending={pending} onEdit={go} onSend={send} />;
      default:
        return <DoneStep mobile={mobile} data={data} />;
    }
  };

  return (
    <div className="flex-1 bg-bg">
      {/* Desktop, 1440 frames 20–23 */}
      <div className="mx-auto hidden w-[1264px] pb-[34px] xl:block">
        <div className="mt-[33px] flex h-[40px] items-center justify-between">
          <nav aria-label="Drobečková navigace" className="flex items-center gap-[13px] text-[15px] leading-[21px] tracking-[-0.01em] whitespace-nowrap">
            <Link href="/" className={clsx(focus, "inline-flex items-center gap-[10px] rounded-md font-semibold text-muted transition-colors duration-200 hover:text-primary")}>
              <Arrow direction="left" className="size-[15px]" />
              <span className="web-underline">Zpět na web</span>
            </Link>
            <span className="font-medium text-muted">/</span>
            <span aria-current="page" className="font-bold text-primary">
              Nezávazná poptávka
            </span>
          </nav>
          <StepTrail step={step} onGo={go} />
        </div>

        <div className="mt-[39px] flex items-stretch justify-between">
          <div className="flex w-[474px] flex-col pt-[34px]">
            <div className="flex h-[30px] items-center gap-[9px]">
              <span className={clsx("size-2 rounded-full", step === 3 ? "bg-web-green" : "bg-primary")} />
              <span className="text-[13px] leading-[18px] font-bold tracking-[-0.005em] text-primary uppercase">Roční předplatné</span>
            </div>
            <h1 className="mt-[22px] text-[55px] leading-[60px] font-bold tracking-[-0.038em] text-ink">
              {LEFT[step].title[0]}
              <br />
              {LEFT[step].title[1]}
            </h1>
            <p className="mt-[22px] w-[431px] text-[19px] leading-[29px] font-medium tracking-[-0.023em] text-text">{LEFT[step].body}</p>
            <ScopeSummary data={data} className="mt-auto mb-[32px]" />
          </div>
          <section aria-label={STEPS[step]} className="flex min-h-[622px] w-[747px] flex-col rounded-[25px] border border-line bg-paper px-[33px] pb-[60px]">
            {panel(false)}
          </section>
        </div>

        <div className="mt-[47px] h-px bg-line" />
        <div className="mt-[19px] flex h-[36px] items-center justify-between text-[14px] leading-[19px] tracking-[-0.01em] text-muted">
          <p className="font-semibold whitespace-pre">{"Social Bridge   /   Roční předplatné"}</p>
          <p className="font-medium">{FOOTNOTE}</p>
        </div>
      </div>

      {/* Mobile, 390 frames M08–M08d */}
      <div className="mx-auto max-w-[480px] px-5 pb-[28px] xl:hidden">
        <MobileProgress step={step} onGo={go} />
        <div className="mt-[25px] flex h-[21px] items-center gap-[7px]">
          <span className={clsx("size-[7px] rounded-full", step === 3 ? "bg-web-green" : "bg-primary")} />
          <span className={clsx("text-[12px] leading-[17px] font-bold tracking-[-0.005em] uppercase", step === 3 ? "text-web-green" : "text-primary")}>
            {MOBILE[step].eyebrow}
          </span>
        </div>
        <h1 className={clsx("mt-[10px] leading-[36px] font-bold text-ink", step === 1 ? "text-[27px] tracking-[-0.023em]" : "text-[30px] tracking-[-0.038em]")}>
          {MOBILE[step].title}
        </h1>
        <p className="mt-[9px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">{MOBILE[step].body}</p>
        {panel(true)}
        <div className="mt-[22px] h-px bg-line" />
        <p className="flex h-[38px] items-center justify-center text-center text-[13px] leading-[18px] font-medium tracking-[-0.005em] text-muted mt-[15px]">
          {FOOTNOTE}
        </p>
      </div>
    </div>
  );
}

/* ---------- step indicators ---------- */

function StepTrail({ step, onGo }: { step: Step; onGo: (s: Step) => void }) {
  return (
    <ol className="flex items-center gap-[11px]">
      {STEPS.map((label, i) => {
        const done = i < step && step < 3;
        const passed = i < step;
        const active = i === step;
        const inner = (
          <>
            <span
              className={clsx(
                "flex size-[30px] items-center justify-center rounded-full text-[14px] leading-[19px] font-bold tracking-[-0.01em]",
                active ? "bg-primary text-on-primary" : passed ? "bg-web-mint text-web-green" : "border border-line bg-paper text-muted",
              )}
            >
              {i + 1}
            </span>
            <span
              className={clsx(
                "text-[14px] leading-[19px] tracking-[-0.01em] whitespace-nowrap",
                active ? "font-bold text-primary" : passed ? "font-semibold text-web-green" : "font-semibold text-muted",
              )}
            >
              {label}
            </span>
          </>
        );
        return (
          <li key={label} className="flex items-center gap-[11px]">
            {i > 0 && <span aria-hidden="true" className={clsx("h-px w-[51px]", i <= step ? "bg-web-green" : "bg-line")} />}
            {done ? (
              <button type="button" onClick={() => onGo(i as Step)} className={clsx(focus, "flex h-9 items-center gap-[9px] rounded-md", i === 2 ? "w-[108px]" : "w-[102px]")}>
                {inner}
              </button>
            ) : (
              <span aria-current={active ? "step" : undefined} className={clsx("flex h-9 items-center gap-[9px]", i === 2 ? "w-[108px]" : "w-[102px]")}>
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function MobileProgress({ step, onGo }: { step: Step; onGo: (s: Step) => void }) {
  return (
    <ol aria-label="Průběh poptávky" className="mt-[18px] flex gap-[6px]">
      {STEPS.map((label, i) => {
        const active = i === step;
        const passed = i < step;
        const cls = clsx(
          "flex h-[44px] w-full flex-col justify-start text-center",
          active ? "font-bold text-primary" : passed ? "font-semibold text-web-green" : "font-semibold text-muted",
        );
        const inner = (
          <>
            <span className={clsx("block h-1 rounded-[2px]", active ? "bg-primary" : passed ? "bg-web-green" : "bg-line")} />
            <span className="mt-[9px] block text-[13px] leading-[18px] tracking-[-0.005em]">{label}</span>
          </>
        );
        return (
          <li key={label} className="flex-1">
            {passed && step < 3 ? (
              <button type="button" onClick={() => onGo(i as Step)} className={clsx(cls, focus)}>
                {inner}
              </button>
            ) : (
              <span aria-current={active ? "step" : undefined} className={cls}>
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- scope summary (left column / mobile card) ---------- */

function ScopeSummary({ data, className }: { data: InquiryInput; className?: string }) {
  const team = teamLabel(data.teamSize);
  const profiles = profilesLabel(data.profiles);
  return (
    <div className={clsx("relative h-[169px] w-[452px] overflow-hidden rounded-[22px] bg-hint", className)}>
      <p className="absolute top-[20px] left-[23px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] text-primary">Váš výběr</p>
      <p className={clsx("absolute top-[55px] left-[23px] text-[24px] leading-[33px] font-bold tracking-[-0.023em]", team ? "text-ink" : "text-muted/70")}>
        {team ?? "Velikost týmu"}
      </p>
      <p className={clsx("absolute top-[92px] left-[23px] text-[24px] leading-[33px] font-bold tracking-[-0.023em]", profiles ? "text-ink" : "text-muted/70")}>
        {profiles ?? "Počet profilů"}
      </p>
      <span aria-hidden="true" className="absolute top-[58.7px] left-[259px] h-[137.8px] w-[227.9px] opacity-[.88]">
        <LogoMark className="size-full" />
      </span>
    </div>
  );
}

function MobileScope({ data, className }: { data: InquiryInput; className?: string }) {
  return (
    <div className={clsx("relative h-[76px] overflow-hidden rounded-2xl bg-hint", className)}>
      <p className="absolute top-3 left-4 text-[13px] leading-[18px] font-semibold tracking-[-0.005em] text-primary">Rozsah předplatného</p>
      <p className="absolute top-[38px] left-4 flex items-center gap-2 text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">
        {teamLabel(data.teamSize)}
        <span className="size-1 rounded-full bg-primary" />
        {profilesLabel(data.profiles)}
      </p>
      <span aria-hidden="true" className="absolute top-[24.6px] right-[-31px] h-[62.4px] w-[103.2px] opacity-[.85]">
        <LogoMark className="size-full" />
      </span>
    </div>
  );
}

/* ---------- shared bits ---------- */

function ErrorText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={clsx("flex items-center gap-2 text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-web-error", className)}>
      <CircleAlert aria-hidden="true" className="size-[18px] shrink-0" />
      {children}
    </p>
  );
}

/** Line, then the action row at the bottom of the desktop panel. */
function PanelFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-auto pt-[24px]">
      <div className="h-px bg-line" />
      <div className="mt-[38px] flex h-[56px] items-center justify-between gap-6">{children}</div>
    </div>
  );
}

/* ---------- 20 / M08 Rozsah ---------- */

type StepProps = {
  mobile: boolean;
  data: InquiryInput;
  set: <K extends keyof InquiryInput>(key: K, value: InquiryInput[K]) => void;
  error: string | null;
};

function ScopeStep({ mobile, data, set, error, onNext }: StepProps & { onNext: () => void }) {
  const questions = (
    <>
      <Choice
        mobile={mobile}
        title="Jak velký je váš tým?"
        hint={mobile ? "Zahrňte i kolegy, kteří obsah schvalují." : "Započítejte i kolegy, kteří obsah pouze schvalují."}
        options={TEAM_OPTIONS}
        value={data.teamSize}
        onChange={(v) => set("teamSize", v as TeamSize)}
        className={mobile ? "mt-[30px]" : "mt-[34px]"}
      />
      <Choice
        mobile={mobile}
        title="Kolik profilů spravujete?"
        hint={mobile ? "Každý účet nebo stránku počítejte zvlášť." : "Každou stránku nebo účet na sociální síti počítejte zvlášť."}
        options={PROFILE_OPTIONS}
        value={data.profiles}
        onChange={(v) => set("profiles", v as ProfileCount)}
        className={mobile ? "mt-[21px]" : "mt-[46px]"}
      />
    </>
  );

  if (mobile) {
    return (
      <>
        {questions}
        {error && <ErrorText className="mt-4">{error}</ErrorText>}
        <button type="button" onClick={onNext} className={clsx(primaryBtn, "mt-[31px] h-[54px] w-full")}>
          Pokračovat ke kontaktu
          <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
        </button>
      </>
    );
  }
  return (
    <>
      {questions}
      <PanelFooter>
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <p className="text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-muted">Bez registrace a bez závazku</p>
        )}
        <button type="button" onClick={onNext} className={clsx(primaryBtn, "h-[56px] w-[273px] shrink-0")}>
          Pokračovat ke kontaktu
          <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
        </button>
      </PanelFooter>
    </>
  );
}

function Choice({
  mobile,
  title,
  hint,
  options,
  value,
  onChange,
  className,
}: {
  mobile: boolean;
  title: string;
  hint: string;
  options: readonly { value: string; label: string }[];
  value: string | null;
  onChange: (v: string) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <fieldset className={className} aria-describedby={`${id}-hint`}>
      <legend
        className={clsx(
          "font-bold text-ink",
          mobile ? "text-[19px] leading-[26px] tracking-[-0.023em]" : "text-[25px] leading-[34px] tracking-[-0.023em]",
        )}
      >
        {title}
      </legend>
      <p
        id={`${id}-hint`}
        className={clsx(
          "font-medium tracking-[-0.01em] text-muted",
          mobile ? "mt-[3px] text-[14px] leading-[19px]" : "mt-[14px] text-[16px] leading-[22px]",
        )}
      >
        {hint}
      </p>
      <div className={clsx(mobile ? "mt-[11px] grid grid-cols-2 gap-x-[10px] gap-y-2" : "mt-[33px] flex gap-[10px]")}>
        {options.map((o) => {
          const selected = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.value)}
              className={clsx(
                focus,
                "flex items-center justify-center text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink transition-colors duration-200",
                mobile ? "h-12 rounded-xl" : "h-[63px] w-[162px] rounded-[14px]",
                selected ? "border-[1.5px] border-primary bg-hint" : "border border-line bg-paper hover:border-primary/50",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ---------- 21 / M08a Kontakt ---------- */

function ContactStep({ mobile, data, set, error, onBack, onNext }: StepProps & { onBack: () => void; onNext: () => void }) {
  const fields = [
    { key: "name", label: "Jméno a příjmení", type: "text", autoComplete: "name", placeholder: "Jana Nováková" },
    { key: "email", label: "Pracovní e-mail", type: "email", autoComplete: "email", placeholder: "jana@firma.cz" },
    { key: "organization", label: "Organizace", type: "text", autoComplete: "organization", placeholder: "Název firmy nebo značky" },
  ] as const;

  const rows = fields.map((f, i) => (
    <ContactRow
      key={f.key}
      mobile={mobile}
      label={f.label}
      first={i === 0}
      input={{
        name: f.key,
        type: f.type,
        autoComplete: f.autoComplete,
        placeholder: f.placeholder,
        required: true,
        maxLength: f.key === "email" ? 320 : 200,
        value: data[f.key],
        onChange: (e) => set(f.key, e.target.value),
      }}
    />
  ));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onNext();
  };

  if (mobile) {
    return (
      <form onSubmit={submit} noValidate>
        <div className="mt-[25px] rounded-[18px] border border-line bg-paper px-[15px] pt-[22px] pb-[14px]">
          <h2 className="text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">Kontaktní údaje</h2>
          <div className="mt-[22px]">{rows}</div>
        </div>
        <MobileScope data={data} className="mt-[15px]" />
        {error && <ErrorText className="mt-4">{error}</ErrorText>}
        <div className="mt-[27px] flex gap-[9px]">
          <button type="button" onClick={onBack} className={clsx(outlineBtn, "h-[54px] w-[92px] shrink-0 gap-2")}>
            <Arrow direction="left" className="size-[15px] transition-transform duration-200 ease-out group-hover:-translate-x-2 motion-reduce:group-hover:translate-x-0" />
            Zpět
          </button>
          <button type="submit" className={clsx(primaryBtn, "h-[54px] flex-1 gap-2")}>
            Zkontrolovat poptávku
            <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
          </button>
        </div>
      </form>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <h2 className="mt-[34px] text-[25px] leading-[34px] font-bold tracking-[-0.023em] text-ink">Kontaktní údaje</h2>
      <div className="mt-[46px] rounded-[17px] bg-bg px-[22px] pt-[21px] pb-[28px]">{rows}</div>
      <PanelFooter>
        <button type="button" onClick={onBack} className={clsx(outlineBtn, "h-[55px] w-[119px] shrink-0")}>
          <Arrow direction="left" className="size-[15px] transition-transform duration-200 ease-out group-hover:-translate-x-2 motion-reduce:group-hover:translate-x-0" />
          Zpět
        </button>
        {error && <ErrorText className="mr-auto">{error}</ErrorText>}
        <button type="submit" className={clsx(primaryBtn, "h-[55px] w-[285px] shrink-0")}>
          Zkontrolovat poptávku
          <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
        </button>
      </PanelFooter>
    </form>
  );
}

function ContactRow({
  mobile,
  label,
  first,
  input,
}: {
  mobile: boolean;
  label: string;
  first: boolean;
  input: ComponentProps<"input">;
}) {
  const id = useId();
  return (
    <div className={clsx(!first && (mobile ? "mt-[9px] border-t border-line pt-[9px]" : "mt-[22px] border-t border-line pt-[22px]"), "group")}>
      <label
        htmlFor={id}
        className={clsx(
          "block font-medium text-muted group-focus-within:text-primary",
          mobile ? "text-[13px] leading-[18px] tracking-[-0.005em]" : "text-[14px] leading-[19px] tracking-[-0.01em]",
        )}
      >
        {label}
      </label>
      <input
        id={id}
        {...input}
        className={clsx(
          "block w-full bg-transparent font-bold text-ink placeholder:font-semibold placeholder:text-muted/50 focus:outline-none",
          mobile ? "mt-[3px] h-[22px] text-[16px] leading-[22px] tracking-[-0.01em]" : "mt-[10px] h-[27px] text-[20px] leading-[27px] tracking-[-0.023em]",
        )}
      />
    </div>
  );
}

/* ---------- 22 / M08c Kontrola ---------- */

function ReviewStep({
  mobile,
  data,
  error,
  pending,
  onEdit,
  onSend,
}: {
  mobile: boolean;
  data: InquiryInput;
  error: string | null;
  pending: boolean;
  onEdit: (s: Step) => void;
  onSend: () => void;
}) {
  const scope = [
    ["Velikost týmu", teamLabel(data.teamSize)],
    ["Počet profilů", profilesLabel(data.profiles)],
  ] as const;
  const contact = [
    [mobile ? "Jméno" : "Kontaktní osoba", data.name.trim()],
    ["Organizace", data.organization.trim()],
    ["Pracovní e-mail", data.email.trim()],
  ] as const;

  const section = (title: string, edit: string, editTo: Step, rows: readonly (readonly [string, string | undefined])[], first: boolean) => (
    <div className={clsx(!first && (mobile ? "mt-[21px] border-t border-line pt-[17px]" : "mt-[42px] border-t border-line pt-[26px]"))}>
      <div className="flex items-center justify-between">
        <h2
          className={clsx(
            "font-bold text-ink",
            mobile ? "text-[17px] leading-[23px] tracking-[-0.01em]" : "text-[22px] leading-[30px] tracking-[-0.023em]",
          )}
        >
          {title}
        </h2>
        <button type="button" onClick={() => onEdit(editTo)} className={clsx(hintBtn, mobile ? "h-11 w-[96px]" : "h-[42px] w-[188px]")}>
          {mobile ? "Upravit" : edit}
        </button>
      </div>
      <dl className={clsx(mobile ? "mt-[13px] space-y-[12px]" : first ? "mt-[32px] space-y-[19px]" : "mt-[39px] space-y-[19px]")}>
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline">
            <dt
              className={clsx(
                "shrink-0 font-medium text-muted",
                mobile ? "w-[124px] text-[14px] leading-[23px] tracking-[-0.01em]" : "w-[236px] text-[15px] leading-[23px] tracking-[-0.01em]",
              )}
            >
              {k}
            </dt>
            <dd
              className={clsx(
                "min-w-0 font-bold break-words text-ink",
                mobile ? "text-[16px] leading-[23px] tracking-[-0.01em]" : "text-[17px] leading-[23px] tracking-[-0.01em]",
              )}
            >
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );

  const sendButton = (cls: string) => (
    <button type="button" onClick={onSend} disabled={pending} aria-busy={pending || undefined} className={clsx(primaryBtn, cls)}>
      {pending ? "Odesílám…" : "Odeslat poptávku"}
      {!pending && <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />}
    </button>
  );

  if (mobile) {
    return (
      <>
        <div className="mt-[25px] rounded-[18px] border border-line bg-paper px-4 pt-[13px] pb-[24px]">
          {section("Roční předplatné", "Upravit rozsah", 0, scope, true)}
          {section("Kontakt pro nabídku", "Upravit kontakt", 1, contact, false)}
        </div>
        {error && <ErrorText className="mt-4">{error}</ErrorText>}
        {sendButton("mt-[27px] h-[54px] w-full")}
      </>
    );
  }
  return (
    <>
      <div className="mt-[25px]">
        {section("Roční předplatné", "Upravit rozsah", 0, scope, true)}
        {section("Kontakt pro nabídku", "Upravit kontakt", 1, contact, false)}
      </div>
      <PanelFooter>
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <p className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-text">Cena na vyžádání</p>
        )}
        {sendButton("h-[56px] w-[322px] shrink-0")}
      </PanelFooter>
    </>
  );
}

/* ---------- 23 / M08d Hotovo ---------- */

function DoneStep({ mobile, data }: { mobile: boolean; data: InquiryInput }) {
  const recipient = (
    <>
      <p className={clsx("font-bold text-ink", mobile ? "text-[17px] leading-[23px] tracking-[-0.01em]" : "text-[19px] leading-[26px] tracking-[-0.023em]")}>
        {data.organization.trim()}
      </p>
      <p className={clsx("font-medium tracking-[-0.01em] break-all text-text", mobile ? "mt-[9px] text-[15px] leading-[21px]" : "mt-[14px] text-[16px] leading-[22px]")}>
        {data.email.trim()}
      </p>
    </>
  );

  if (mobile) {
    return (
      <>
        <div className="mt-[25px] rounded-[18px] border border-line bg-paper px-4 pt-[17px] pb-[19px]">
          <h2 className="text-[19px] leading-[26px] font-bold tracking-[-0.023em] text-ink">Kam nabídka přijde?</h2>
          <p className="mt-[11px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">
            Nabídku ročního předplatného pošleme na váš pracovní e-mail.
          </p>
          <div className="mt-[14px] border-t border-line pt-[13px]">{recipient}</div>
        </div>
        <MobileScope data={data} className="mt-[15px]" />
        <Link href="/ukazka" className={clsx(primaryBtn, "mt-[24px] h-[54px] w-full")}>
          Prohlédnout si systém
          <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
        </Link>
        <Link href="/" className={clsx(outlineBtn, "mt-[12px] h-[54px] w-full")}>
          Zpět na úvod
        </Link>
      </>
    );
  }
  return (
    <>
      <p className="mt-[31px] inline-flex h-[28px] w-fit items-center gap-[7px] rounded-[9px] bg-web-mint px-[13px] text-[13px] leading-[18px] font-bold tracking-[-0.005em] text-web-green">
        <span className="size-[7px] rounded-full bg-web-green" />
        Poptávka odeslána
      </p>
      <h2 className="mt-[50px] text-[31px] leading-[42px] font-bold tracking-[-0.038em] text-ink">Poptávka je odeslaná.</h2>
      <p className="mt-[31px] w-[655px] text-[18px] leading-[28px] font-medium tracking-[-0.023em] text-text">
        Nabídku ročního předplatného připravíme pro níže uvedenou organizaci a pošleme ji na váš pracovní e-mail.
      </p>
      <div className="mt-[66px] rounded-2xl bg-bg px-[21px] pt-[19px] pb-[25px]">{recipient}</div>
      <PanelFooter>
        <Link href="/" className={clsx(outlineBtn, "h-[56px] w-[183px] shrink-0")}>
          Zpět na úvod
        </Link>
        <Link href="/ukazka" className={clsx(primaryBtn, "h-[56px] w-[287px] shrink-0")}>
          Prohlédnout si systém
          <Arrow className="size-[15px] transition-transform duration-200 ease-out group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0" />
        </Link>
      </PanelFooter>
    </>
  );
}
