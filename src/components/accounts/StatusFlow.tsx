import clsx from "clsx";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { ActionButton } from "@/components/settings/ActionButton";
import { Btn, type ButtonTone, Card } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { ACCOUNTS, TrailHeader } from "./parts";

export type FlowTone = "sand" | "mint" | "danger" | "neutral";

const BOX: Record<FlowTone, string> = {
  sand: "bg-sand text-amber",
  mint: "bg-mint text-green",
  danger: "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]",
  neutral: "bg-well text-muted",
};

/** A link, or a Server Function (live app: pause, resume). */
type Action = { label: string; href: string; tone?: ButtonTone; action?: () => Promise<{ error: string } | void>; native?: boolean };

function ActionBtn({ a, width, className }: { a: Action; width: number; className: string }) {
  if (a.action)
    return (
      <ActionButton action={a.action} tone={a.tone ?? "primary"} height={49} width={width} className={className}>
        {a.label}
      </ActionButton>
    );
  return (
    <Btn href={a.href} native={a.native} tone={a.tone ?? "primary"} height={49} width={width} className={className}>
      {a.label}
    </Btn>
  );
}

export type StatusFlowProps = {
  account: SocialAccount;
  crumb: string;
  title: string;
  chip: { label: string; tone: FlowTone };
  heading: string;
  text: string;
  box: { title: string; text: string; tone: FlowTone };
  secondary: Action;
  primary: Action;
  steps: { title: string; text: string }[];
  stepsTitle: string;
  /** "Sítě a účty" as the change leaves it (?pozastaveno=, ?obnoveno=). */
  listHref?: string;
};

/**
 * The two-card layout of S09, S10, S15, S16 and S20: the profile with its state, what the
 * change means, and the steps beside it.
 */
export function StatusFlow({ account, crumb, title, chip, heading, text, box, secondary, primary, steps, stepsTitle, listHref = ACCOUNTS }: StatusFlowProps) {
  return (
    <>
      <TrailHeader
        trail={[{ label: "Nastavení", href: "/nastaveni" }, { label: "Sítě a účty", href: ACCOUNTS }, { label: crumb }]}
        title={title}
        actionsTop={44}
        actions={
          <Btn href={listHref} tone="outline-bold" width={177}>
            <span className="whitespace-pre">{"←   Sítě a účty"}</span>
          </Btn>
        }
      />
      <div className="mt-[27px] flex gap-[22px]">
        <Card className="relative h-[691px] min-w-0 flex-1">
          <NetworkBadge network={account.network} size={60} className="absolute top-[29px] left-[29px]" />
          <h2 className="absolute top-[26px] left-[108px] text-[24px] leading-[33px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{account.handle}</h2>
          <p className="absolute top-[66px] left-[108px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
            {`${NETWORK_LABEL[account.network]}   /   ${account.brand}`}
          </p>
          <span
            className={clsx(
              "absolute top-[37px] left-[605px] inline-flex h-7 w-[191px] items-center justify-center gap-[7px] rounded-[9px] text-[13px] leading-[18px] font-bold tracking-[-0.005em]",
              BOX[chip.tone],
            )}
          >
            <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
            {chip.label}
          </span>
          <div className="absolute top-[126px] left-[28px] right-[28px] h-px bg-line" />
          <h3 className="absolute top-[170px] left-[29px] text-[23px] leading-[31px] font-bold tracking-[-0.023em] text-ink">{heading}</h3>
          <p className="absolute top-[232px] left-[29px] right-[29px] text-[17px] leading-[26px] font-medium tracking-[-0.01em] text-text">{text}</p>
          <div className={clsx("absolute top-[354px] left-[29px] right-[29px] h-[121px] rounded-[15px] px-[22px] pt-[22px]", BOX[box.tone])}>
            <p className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">{box.title}</p>
            <p className="mt-4 text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-text">{box.text}</p>
          </div>
          <div className="absolute top-[557px] left-[29px] right-[29px] h-px bg-line" />
          <ActionBtn a={{ ...secondary, tone: secondary.tone ?? "outline-bold" }} width={257} className="absolute top-[594px] left-[29px]" />
          <ActionBtn a={primary} width={328} className="absolute top-[594px] left-[470px]" />
        </Card>

        <Card className="relative h-[691px] flex-1">
          <h2 className="absolute top-[26px] left-6 text-[22px] leading-[30px] font-bold tracking-[-0.023em] text-ink">{stepsTitle}</h2>
          <ol className="absolute top-[105px] left-6 flex w-[433px] flex-col gap-[117px]">
            {steps.map((step, i) => (
              <li key={step.title} className="relative h-9 pl-[52px]">
                <span className="absolute top-0 left-0 flex size-9 items-center justify-center rounded-[12px] bg-hint text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-primary">
                  {`0${i + 1}`}
                </span>
                <p className="pt-1 text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">{step.title}</p>
                <p className="mt-[17px] w-[381px] text-[15px] leading-[23px] font-medium tracking-[-0.01em] text-text">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="absolute top-[557px] left-6 h-px w-[443px] bg-line" />
          <Btn href={listHref} tone="soft" height={48} width={443} className="absolute top-[594px] left-6">
            <span className="font-bold">Přehled účtů</span>
          </Btn>
        </Card>
      </div>
    </>
  );
}
