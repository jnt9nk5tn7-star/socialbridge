import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon, CheckIcon } from "@/components/icons";
import { FOCUS } from "@/components/settings/parts";
import { countryOf } from "@/lib/countries";
import type { WorkspaceNetwork } from "@/lib/domain-settings";
import { CodeTile, ProfileIcon, WORKSPACES, WsButton } from "./parts";

export const SETUP_STEPS = [
  { key: "nazev", label: "Název a země", path: "" },
  { key: "profily", label: "Sociální profily", path: "/profily" },
  { key: "lide", label: "Lidé a role", path: "/lide" },
] as const;

export type SetupStep = (typeof SETUP_STEPS)[number]["key"];

/** Wizard state carried between the steps in the address. */
export type SetupState = { name: string; country: string; networks: string[]; people: string[] };

/**
 * A real setup (signed-in user, not the prototype's sample): the owner shown in the preview, and
 * the wizard saves the workspace at the end instead of only showing it.
 */
/** `first`: the account has no workspace yet, so there is nothing to cancel back to. */
export type LiveSetup = { owner: { name: string; initials: string }; first: boolean };

export function setupHref(path: string, { name, country, networks, people }: SetupState) {
  const query = new URLSearchParams();
  if (name) query.set("nazev", name);
  if (country) query.set("zeme", country);
  query.set("profily", networks.join(","));
  if (people.length) query.set("lide", people.join(","));
  return `${WORKSPACES}/novy${path}?${query}`;
}

/**
 * Reads the wizard state. The prototype starts from its sample ("Sever Polsko", two profiles);
 * a real setup starts empty in Česko.
 */
export function readSetup(
  params: { nazev?: string | string[]; zeme?: string | string[]; profily?: string | string[]; lide?: string | string[] },
  live = false,
): SetupState {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const list = (v: string | undefined) => (v ? v.split(",").filter(Boolean) : []);
  const profily = one(params.profily);
  return {
    name: one(params.nazev) ?? (live ? "" : "Sever Polsko"),
    country: one(params.zeme) ?? (live ? "CZ" : "PL"),
    networks: profily === undefined ? (live ? [] : ["instagram", "facebook"]) : list(profily),
    people: list(one(params.lide)),
  };
}

function StepTabs({ active, state }: { active: SetupStep; state: SetupState }) {
  const activeIndex = SETUP_STEPS.findIndex((s) => s.key === active);
  return (
    <nav aria-label="Postup nastavení" className="flex h-[68px] items-center gap-[6px] rounded-[18px] border border-line bg-paper px-[7px]">
      {SETUP_STEPS.map((step, i) => {
        const current = i === activeIndex;
        const done = i < activeIndex;
        return (
          <Link
            key={step.key}
            href={setupHref(step.path, state)}
            aria-current={current ? "step" : undefined}
            className={clsx(
              "flex h-[52px] w-[369px] items-center gap-[13px] rounded-[12px] px-5 text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200",
              current ? "bg-hint text-primary" : done ? "text-ink hover:bg-hint/60" : "text-muted hover:bg-hint/60",
              FOCUS,
            )}
          >
            <span
              className={clsx(
                "flex size-[29px] shrink-0 items-center justify-center rounded-full text-[14px] leading-[19px]",
                current ? "bg-primary text-on-primary" : done ? "bg-mint text-green" : "bg-bg text-muted",
              )}
            >
              {done ? <CheckIcon size={15} /> : i + 1}
            </span>
            {step.label}
          </Link>
        );
      })}
    </nav>
  );
}

const DEMO_OWNER = { name: "Jakub Čech", initials: "JČ" };

/** "Živý náhled prostoru": the right-hand card of every wizard step. */
function Summary({
  name,
  country,
  networks,
  owner,
}: {
  name: string;
  country: string;
  networks?: WorkspaceNetwork[];
  owner: { name: string; initials: string };
}) {
  const place = countryOf(country);
  return (
    <aside aria-label="Náhled prostoru" className="flex h-[511px] w-[360px] shrink-0 flex-col gap-[23px] rounded-[24px] border border-line bg-paper p-[25px]">
      <div className="flex h-[61px] items-center gap-[15px]">
        <CodeTile code={country} tone="sand" size={52} radius={16} textClassName="text-[19px] leading-[26px] tracking-[-0.01em]" />
        <div className="min-w-0 tracking-[-0.01em]">
          <p className="truncate text-[19px] leading-[26px] font-bold text-ink">{name || "Bez názvu"}</p>
          <p className="mt-1 text-[15px] leading-[21px] font-medium whitespace-pre text-muted">{`${place.name}  ·  ${place.city}`}</p>
        </div>
      </div>
      <div className="h-[104px] rounded-[15px] bg-bg px-4 py-[15px] text-[15px] leading-[22px] tracking-[-0.01em]">
        <p className="text-[16px] font-bold text-ink">Pouze na pozvání</p>
        <p className="mt-[9px] w-[274px] font-medium text-muted">Ty rozhodneš, kdo uvidí profily, plán a výsledky tohoto prostoru.</p>
      </div>
      <div className="h-[95px] tracking-[-0.01em]">
        <p className="text-[16px] leading-[22px] font-bold text-ink">Sociální profily</p>
        {networks === undefined ? (
          <p className="mt-[13px] text-[15px] leading-[21px] font-medium text-muted">Vybereš v dalším kroku.</p>
        ) : networks.length === 0 ? (
          <p className="mt-[13px] text-[15px] leading-[21px] font-medium text-muted">Zatím bez profilů.</p>
        ) : (
          <ul className="mt-[13px] flex gap-[10px]">
            {networks.map((n) => (
              <li key={n}>
                <ProfileIcon network={n} size={35} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">Přístup do prostoru</p>
        <p className="mt-[10px] flex h-7 items-center gap-[10px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] whitespace-pre text-text">
          <CodeTile code={owner.initials} tone="espresso" size={27} radius={8} textClassName="text-[10px] leading-[14px] tracking-[-0.01em]" />
          {`${owner.name}  ·  vlastník`}
        </p>
      </div>
    </aside>
  );
}

/**
 * "Nastavení prostoru" (P02–P04): title, the three steps, the step's card with a live
 * preview next to it, and back / next below.
 */
export function SetupShell({
  step,
  state,
  summaryNetworks,
  title,
  subtitle,
  next,
  live,
  note,
  children,
}: {
  step: SetupStep;
  state: SetupState;
  /** Profiles shown in the preview; undefined before step 2. */
  summaryNetworks?: WorkspaceNetwork[];
  title: string;
  subtitle: string;
  /** The step's main action: a link to the next step, or (last step of a real setup) saving. */
  next: { label: string; href?: string; onClick?: () => void; pending?: boolean };
  live?: LiveSetup;
  /** Replaces the footer's note, e.g. an error from saving. */
  note?: string;
  children: ReactNode;
}) {
  const index = SETUP_STEPS.findIndex((s) => s.key === step);
  const back = index === 0 ? WORKSPACES : setupHref(SETUP_STEPS[index - 1].path, state);
  return (
    <div className="mx-auto flex w-[1136px] flex-col gap-[26px] pt-[47px]">
      <div className="flex h-[76px] items-center justify-between">
        <div>
          <h1 className="text-[35px] leading-[48px] font-extrabold tracking-[-0.045em] whitespace-nowrap text-ink">Nastavení prostoru</h1>
          <p className="mt-[6px] text-[17px] leading-[23px] font-medium tracking-[-0.01em] text-muted">
            Název, profily i přístup můžeš kdykoliv změnit.
          </p>
        </div>
        {!live?.first && (
          <WsButton href={WORKSPACES} tone="outline" width={110}>
            Zrušit
          </WsButton>
        )}
      </div>
      <StepTabs active={step} state={state} />
      <div className="flex h-[518px] items-start gap-6">
        <section
          aria-labelledby="setup-step-title"
          className="flex h-[511px] w-[752px] shrink-0 flex-col gap-[18px] rounded-[24px] border border-line bg-paper px-[31px] py-[27px]"
        >
          <div className="h-[77px] tracking-[-0.01em]">
            <h2 id="setup-step-title" className="text-[26px] leading-[36px] font-bold tracking-[-0.03em] text-ink">
              {title}
            </h2>
            <p className="mt-[5px] text-[16px] leading-[22px] font-medium text-muted">{subtitle}</p>
          </div>
          {children}
        </section>
        <Summary name={state.name} country={state.country} networks={summaryNetworks} owner={live?.owner ?? DEMO_OWNER} />
      </div>
      <div className="flex h-[54px] items-center justify-between">
        {live?.first && index === 0 ? (
          <span className="w-[122px]" />
        ) : (
          <WsButton href={back} tone="outline" width={122} icon={<ArrowLeftIcon size={18} />}>
            Zpět
          </WsButton>
        )}
        <p className="text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
          {note ?? (live ? "Prostor se uloží po dokončení" : "Ukázková data  ·  žádná pozvánka se neodešle")}
        </p>
        <WsButton href={next.href} onClick={next.onClick} tone="primary" width={236} className={next.pending ? "pointer-events-none opacity-70" : undefined}>
          {next.pending ? "Ukládám…" : next.label}
        </WsButton>
      </div>
    </div>
  );
}
