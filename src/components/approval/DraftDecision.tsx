import type { ReactNode } from "react";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { PostStepper } from "@/components/editor/PostStepper";
import {
  byTime,
  draftSteps,
  type DraftState,
  TERMS,
  TIMELINE,
  variantHref,
  variantsCount,
  variantText,
  variantTime,
  withState,
} from "@/components/editor/routes";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  LayersIcon,
  PencilIcon,
  SendIcon,
  SmallTickIcon,
  TickCircleIcon,
} from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { StateBadge } from "@/components/ui/StateBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type DraftApproval, type PostDraft, type PostVariant, type PublishPlan } from "@/lib/domain";
import { inWeekday, longDayAndTime, past } from "./format";
import { ActionButton, Avatar, DecisionChip } from "./parts";
import { reviewHref, SCHEDULED } from "./routes";

/** The three moments of a draft's approval with both variants side by side. */
export type DraftStage = "request" | "review" | "approved";

/**
 * "10 / Žádost o schválení", "11 / Kontrola obou variant", "12 / Termíny potvrzeny"
 * (Figma 4:11, 4:12, 4:13): the variants in order of publication and a panel with the
 * approver, the deadline or the way of publishing, and the decision.
 */
export function DraftDecision({
  stage,
  draft,
  plan,
  approval,
  state,
}: {
  stage: DraftStage;
  draft: PostDraft;
  plan: PublishPlan;
  approval: DraftApproval;
  state: DraftState;
}) {
  const { approver, author } = approval;
  const editor = variantHref(draft.variants[0].network, "", state);
  const timeline = withState(TIMELINE, state);
  const review = withState(reviewHref(draft.id), state);
  const steps = draftSteps(draft, { content: variantsCount(draft.variants.length), active: 3, state });
  if (stage === "request") {
    steps[3] = { ...steps[3], detail: "Žádost" };
  } else {
    // The approver's screens lead every stage to the post's timeline.
    for (const step of steps) step.href = timeline;
    if (stage === "approved") steps[4] = { ...steps[4], detail: "V plánu" };
  }

  const header = {
    request: {
      title: "Odeslat ke schválení",
      subtitle: `${draft.title}    /    ${draft.campaign}`,
      back: { href: withState(TERMS, state), label: "Zpět na termíny" },
    },
    review: {
      title: "Schválit obě varianty",
      subtitle: `${draft.title}    /    Ke kontrole od ${draft.authorGenitive}`,
      back: { href: "/schvalovani", label: "Zpět na schvalování" },
    },
    approved: {
      title: "Obě varianty jsou v plánu",
      subtitle: `${draft.title}    /    ${past(approver, "Schválil")} ${approver.name}`,
      back: { href: "/plan", label: "Zpět do plánu" },
    },
  }[stage];

  return (
    <>
      <EditorHeader
        backHref={header.back.href}
        backLabel={header.back.label}
        title={header.title}
        subtitle={header.subtitle}
        actionsTop={stage === "review" ? 10 : 18}
        actions={
          stage === "request" ? (
            <span className="mr-px">
              <StateBadge state="draft" />
            </span>
          ) : stage === "review" ? (
            <>
              <ActionButton
                href={withState(reviewHref(draft.id, "po-sitich"), state)}
                tone="hint"
                icon={<LayersIcon />}
                className="h-11 w-[243px]"
              >
                Rozhodnout po sítích
              </ActionButton>
              <ActionButton
                href={editor}
                tone="outline"
                icon={<PencilIcon size={18} strokeWidth={1.1083} />}
                className="mr-[-1px] h-11 w-[195px]"
              >
                Upravit v editoru
              </ActionButton>
            </>
          ) : (
            <DecisionChip tone="mint" icon={<SmallTickIcon strokeWidth={1.07917} />} className="mt-[3px] mr-[53px]">
              Naplánováno
            </DecisionChip>
          )
        }
      />
      <PostStepper className="mt-[15px]" steps={steps} active={stage === "approved" ? 4 : 3} fullHref={timeline} />

      <div className="mt-[22px] flex gap-5">
        {byTime(draft.variants, state).map((variant) => (
          <VariantCard key={variant.network} draft={draft} variant={variant} state={state} approved={stage === "approved"} />
        ))}

        <section
          aria-labelledby="rozhodnuti"
          className="relative h-[704px] w-[464px] shrink-0 rounded-[18px] border border-line bg-paper"
        >
          <h2 id="rozhodnuti" className="absolute top-[28px] left-[26px] text-[25px] leading-[34px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            {{ request: "Kdo příspěvek schválí?", review: "Tvoje rozhodnutí", approved: "Všechno připraveno" }[stage]}
          </h2>
          <div className="absolute top-[87px] left-[26px] flex h-[80px] w-[410px] items-center gap-[13px] rounded-[14px] bg-well px-[17px]">
            <Avatar member={approver} tone="hint" size={41} />
            <div className="flex w-[290px] flex-col gap-[3px] whitespace-nowrap">
              <span className="text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">{approver.name}</span>
              <span className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] text-text">{approver.role}</span>
            </div>
          </div>

          {stage === "approved" ? (
            <Detail
              label="Způsob publikace"
              value="Automaticky na obou sítích"
              heading="Co bude dál?"
              text={`${capitalize(inWeekday(draft.date))} se obě varianty vydají ve zvolených časech. Každá dostane vlastní stav a své výsledky.`}
            />
          ) : (
            <Detail
              label="Termín pro schválení"
              value={longDayAndTime(plan.decideBy.date, plan.decideBy.time)}
              heading={`Poznámka od ${author.firstNameGenitive}`}
              text={approval.note}
            />
          )}

          {stage !== "approved" && (
            <p className="absolute top-[511px] left-[26px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-text">
              {stage === "request" ? "Do schválení se nic nezveřejní." : "Schválení naplánuje oba příspěvky."}
            </p>
          )}

          {stage === "request" && (
            <Decision
              primary={{ label: "Odeslat žádost", href: review, icon: <SendIcon size={18} strokeWidth={1.6625} /> }}
              secondary={{ label: "Zpět k úpravám", href: editor }}
            />
          )}
          {stage === "review" && (
            <Decision
              primary={{ label: "Schválit a naplánovat", href: withState(SCHEDULED, state), icon: <CheckIcon strokeWidth={1.6875} /> }}
              secondary={{ label: "Vrátit do editoru", href: editor }}
            />
          )}
          {stage === "approved" && (
            <Decision
              primary={{ label: "Zobrazit v plánu", href: "/plan", icon: <CalendarIcon /> }}
              // "Ukázat den vydání" opens "O06 / Den vydání", which comes with the publication screens.
              secondary={{ label: "Ukázat den vydání", icon: <ChartIcon /> }}
            />
          )}
        </section>
      </div>
    </>
  );
}

function capitalize(text: string) {
  return `${text[0].toUpperCase()}${text.slice(1)}`;
}

/** "Termín pro schválení" with its value, a line, and the terracotta heading with a paragraph. */
function Detail({ label, value, heading, text }: { label: string; value: string; heading: string; text: string }) {
  return (
    <>
      <p className="absolute top-[208px] left-[26px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
        {label}
      </p>
      <p className="absolute top-[236px] left-[26px] text-[19px] leading-[26px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
        {value}
      </p>
      <span aria-hidden="true" className="absolute top-[293px] left-[26px] h-px w-[410px] bg-line" />
      <h3 className="absolute top-[330px] left-[26px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-primary">
        {heading}
      </h3>
      <p className="absolute top-[367px] left-[26px] w-[391px] text-[17px] leading-[26px] font-medium tracking-[-0.014em] text-ink">{text}</p>
    </>
  );
}

/** The panel's two full-width buttons: the decision and the way back. */
function Decision({
  primary,
  secondary,
}: {
  primary: { label: string; href?: string; icon: ReactNode };
  secondary: { label: string; href?: string; icon?: ReactNode };
}) {
  return (
    <>
      <ActionButton href={primary.href} tone="primary" icon={primary.icon} className="absolute top-[556px] left-[26px] h-[50px] w-[410px]">
        {primary.label}
      </ActionButton>
      <ActionButton
        href={secondary.href}
        tone="outline-accent"
        icon={secondary.icon ?? <ArrowLeftIcon size={18} />}
        className="absolute top-[621px] left-[26px] h-[49px] w-[410px]"
      >
        {secondary.label}
      </ActionButton>
    </>
  );
}

/** One variant as it will go out: picture, text, day and time, and whether it is ready. */
function VariantCard({
  draft,
  variant,
  state,
  approved,
}: {
  draft: PostDraft;
  variant: PostVariant;
  state: DraftState;
  approved: boolean;
}) {
  return (
    <article
      aria-label={NETWORK_LABEL[variant.network]}
      className="relative h-[704px] w-[420px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
    >
      <div className="absolute top-[18px] left-[20px] flex h-[41px] w-[378px] items-center gap-[10px]">
        <NetworkBadge network={variant.network} size={26} />
        <h2 className="text-[18px] leading-[25px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">{NETWORK_LABEL[variant.network]}</h2>
        <span className="flex h-7 items-center rounded-[9px] bg-well px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-text">
          {POST_FORMAT_LABEL[variant.format]}
        </span>
      </div>
      <div className="absolute top-[79px] left-[20px] h-[292px] w-[378px]">
        <PostMediaView media={draft.media} sizes="378px" className="size-full rounded-[12px]" />
      </div>
      <p className="absolute top-[393px] left-[20px] w-[378px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] text-text">
        {variantText(variant, state.text)}
      </p>
      <span aria-hidden="true" className="absolute top-[551px] left-[20px] h-px w-[378px] bg-line" />
      <p className="absolute top-[575px] left-[20px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
        {longDate(fromKey(draft.date))}
      </p>
      <p className="absolute top-[571px] left-[329px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-primary">
        {variantTime(variant, state)}
      </p>
      <p className="absolute top-[608px] left-[20px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
        {"Praha  ·  automatické vydání"}
      </p>
      <p className="absolute top-[648px] left-[20px] flex h-8 items-center gap-2 text-[14px] leading-[19px] font-bold tracking-[-0.004em] whitespace-nowrap text-green">
        <TickCircleIcon strokeWidth={1.3875} />
        {approved ? "Schváleno a naplánováno" : "Připraveno k vydání"}
      </p>
    </article>
  );
}
