import type { ReactNode } from "react";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { PostStepper } from "@/components/editor/PostStepper";
import {
  byTime,
  draftSteps,
  type DraftState,
  NETWORK_LOCATIVE,
  TIMELINE,
  variantsCount,
  variantText,
  variantTime,
  withState,
} from "@/components/editor/routes";
import { ArrowLeftIcon, CalendarIcon, ChatIcon, CheckIcon, PencilIcon, SmallTickIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type DraftApproval, type PostDraft, type PostVariant } from "@/lib/domain";
import { FORMAT_NOUN } from "./format";
import { ActionButton, DecisionChip, type DecisionTone } from "./parts";
import { QUEUE, reviewHref, SCHEDULED } from "./routes";

/** Deciding each network on its own (53), the result (54), and the rewritten variant (55). */
export type NetworkStage = "decide" | "partial" | "revised";

/**
 * Positions of the two rows in "Rozhodnutí podle sítě": the prototype places the second row's
 * parts a few pixels apart from the first, and draws its text a size larger.
 */
const ROWS = [
  { badge: 27, name: 35, time: 68, chip: 35, media: 117, text: 125, left: 233, size: 16, width: 517 },
  { badge: 347, name: 351, time: 385, chip: 353, media: 432, text: 442, left: 234, size: 17, width: 515 },
] as const;

/**
 * "53 / Rozhodnout po sítích", "54 / Schváleno částečně", "55 / Opravený Reel" (Figma
 * 12:1634–12:1636): approving one variant while the other goes back to the author, and
 * checking its new version.
 */
export function NetworkDecision({
  stage,
  draft,
  approval,
  state,
}: {
  stage: NetworkStage;
  draft: PostDraft;
  approval: DraftApproval;
  state: DraftState;
}) {
  const { approver, author, returned, revision } = approval;
  const variants = byTime(draft.variants, state);
  const back = variants.find((variant) => variant.network === returned.network) ?? variants[variants.length - 1];
  const kept = variants.find((variant) => variant !== back) ?? variants[0];
  const backNoun = FORMAT_NOUN[back.format];
  const keptNoun = FORMAT_NOUN[kept.format];
  const timeline = withState(TIMELINE, state);
  const partial = withState(reviewHref(draft.id, "po-sitich/castecne"), state);

  const steps = draftSteps(draft, { content: variantsCount(draft.variants.length), active: 3, state });
  for (const step of steps) step.href = timeline;
  steps[3] = { ...steps[3], detail: { decide: "Po sítích", partial: "Dílčí souhlas", revised: "Nová verze" }[stage] };

  const screen = {
    decide: {
      title: "Rozhodnout po sítích",
      back: { href: withState(reviewHref(draft.id), state), label: "Zpět na obě varianty" },
      panel: `Komentář k ${backNoun.dat}`,
      heading: "Po potvrzení",
      text: `${keptNoun.long} na ${NETWORK_LOCATIVE[kept.network]} se naplánuje samostatně. ${backNoun.nom} se vrátí ${author.firstNameDative} s komentářem a vydání se pozastaví.`,
      primary: { label: `Schválit ${keptNoun.acc} a vrátit ${backNoun.acc}`, href: partial, icon: <CheckIcon strokeWidth={1.6875} /> },
      secondary: { label: "Zpět na obě varianty", href: withState(reviewHref(draft.id), state), icon: <ArrowLeftIcon size={18} /> },
    },
    partial: {
      title: `${keptNoun.nom} je v plánu, ${backNoun.nom} čeká na úpravu`,
      back: { href: QUEUE, label: "Zpět na schvalování" },
      panel: "Čekáme na úpravu",
      heading: "Co už je potvrzené",
      text: `${NETWORK_LABEL[kept.network]} vyjde v původním termínu. ${backNoun.nom} se bez nové kontroly nevydá. V plánu uvidíš oba stavy.`,
      primary: {
        label: `Zkontrolovat novou verzi ${backNoun.gen}`,
        href: withState(reviewHref(draft.id, "po-sitich/nova-verze"), state),
        icon: <PencilIcon size={18} strokeWidth={1.1083} />,
      },
      secondary: { label: "Zobrazit v plánu", href: "/plan", icon: <CalendarIcon /> },
    },
    revised: {
      title: `Kontrola ${backNoun.feminine ? "opravené" : "opraveného"} ${backNoun.gen}`,
      back: { href: partial, label: "Zpět na rozhodnutí" },
      panel: "Znovu ke schválení",
      heading: "Co se změní",
      text: `Naplánuje se pouze nová verze ${backNoun.gen}. ${keptNoun.long} na ${NETWORK_LOCATIVE[kept.network]} si ponechá původní termín a schválení.`,
      primary: {
        label: `Schválit ${backNoun.feminine ? "opravenou" : "opravený"} ${backNoun.acc}`,
        href: withState(SCHEDULED, state),
        icon: <CheckIcon strokeWidth={1.6875} />,
      },
      secondary: { label: "Zpět na rozhodnutí", href: partial, icon: <ArrowLeftIcon size={18} /> },
    },
  }[stage];

  const chip = (variant: PostVariant): { tone: DecisionTone; icon: ReactNode; label: string } => {
    const tick = { tone: "mint" as const, icon: <SmallTickIcon strokeWidth={1.07917} /> };
    if (variant === kept) return { ...tick, label: stage === "decide" ? "Schválit" : "V plánu" };
    if (stage === "revised") return { tone: "hint", icon: <PencilIcon />, label: "Nová verze" };
    return { tone: "pink", icon: <ChatIcon />, label: stage === "decide" ? "Vrátit" : "K úpravě" };
  };

  return (
    <>
      <EditorHeader
        backHref={screen.back.href}
        backLabel={screen.back.label}
        title={screen.title}
        subtitle={`${draft.title}    /    ${longDate(fromKey(draft.date))}    /    ${draft.brand}`}
      />
      <PostStepper className="mt-[15px]" steps={steps} active={3} fullHref={timeline} />

      <div className="mt-[20px] flex gap-[21px]">
        <section
          aria-label="Rozhodnutí podle sítě"
          className="relative h-[715px] w-[791px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
        >
          {variants.slice(0, 2).map((variant, i) => {
            const row = ROWS[i];
            const decision = chip(variant);
            const revisedRow = stage === "revised" && variant === back;
            return (
              <article key={variant.network} aria-label={NETWORK_LABEL[variant.network]}>
                {i > 0 && <span aria-hidden="true" className="absolute top-[317px] left-[27px] h-px w-[735px] bg-line" />}
                <NetworkBadge network={variant.network} size={49} className="absolute left-[26px]" style={{ top: row.badge }} />
                <h2
                  className="absolute left-[102px] text-[21px] leading-[29px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
                  style={{ top: row.name }}
                >
                  {NETWORK_LABEL[variant.network]}
                </h2>
                <p
                  className="absolute left-[102px] text-[16px] leading-[22px] font-semibold tracking-[-0.014em] whitespace-nowrap text-muted"
                  style={{ top: row.time }}
                >
                  {variantTime(variant, state)}
                </p>
                <DecisionChip tone={decision.tone} icon={decision.icon} className="absolute left-[625px]" style={{ top: row.chip }}>
                  {decision.label}
                </DecisionChip>
                <div
                  className="absolute left-[26px] w-[184px]"
                  style={{ top: row.media, height: variant.format === "reel" ? 247 : 158 }}
                >
                  <PostMediaView media={draft.media} stars="cardThumb" sizes="184px" className="size-full rounded-[13px]" />
                </div>
                {revisedRow ? (
                  <>
                    <p
                      className="absolute top-[441px] left-[234px] text-[14px] leading-[19px] font-bold tracking-[-0.004em] whitespace-pre text-primary"
                    >
                      {`Verze ${revision.version}   /   ${author.name}`}
                    </p>
                    <p className="absolute top-[481px] left-[234px] w-[518px] text-[17px] leading-[25px] font-medium tracking-[-0.014em] text-text">
                      {revision.text}
                    </p>
                    <p className="absolute top-[626px] left-[234px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-green">
                      {`Změna se týká jen textu na ${NETWORK_LOCATIVE[variant.network]}.`}
                    </p>
                  </>
                ) : (
                  <>
                    <p
                      className="absolute font-medium tracking-[-0.014em] text-text"
                      style={{ top: row.text, left: row.left, width: row.width, fontSize: row.size, lineHeight: "25px" }}
                    >
                      {variantText(variant, state.text)}
                    </p>
                    {variant.duration && (
                      <p className="absolute top-[629px] left-[234px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
                        {`${POST_FORMAT_LABEL[variant.format]}   /   ${variant.duration}    ·    Bez úprav videa`}
                      </p>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </section>

        <section aria-labelledby="duvod" className="relative h-[715px] w-[532px] shrink-0 rounded-[18px] border border-line bg-paper">
          <h2 id="duvod" className="absolute top-[27px] left-[25px] text-[24px] leading-[33px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            {screen.panel}
          </h2>
          <div className="absolute top-[92px] left-[24px] h-[187px] w-[482px] rounded-[14px] bg-well">
            <p className="absolute top-[19px] left-[18px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-pre text-primary">
              {`${approver.name}   /   pro ${author.nameAccusative}`}
            </p>
            {stage === "decide" ? (
              <textarea
                aria-label={`Komentář pro ${author.nameAccusative}`}
                defaultValue={returned.comment}
                rows={4}
                className="absolute top-[62px] left-[18px] h-[100px] w-[438px] resize-none rounded-[6px] bg-transparent p-0 text-[17px] leading-[25px] font-medium tracking-[-0.014em] text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              />
            ) : (
              <p className="absolute top-[62px] left-[18px] w-[438px] text-[17px] leading-[25px] font-medium tracking-[-0.014em] text-ink">
                {returned.comment}
              </p>
            )}
          </div>
          <h3 className="absolute top-[329px] left-[25px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-primary">
            {screen.heading}
          </h3>
          <p className="absolute top-[369px] left-[25px] w-[465px] text-[17px] leading-[27px] font-medium tracking-[-0.014em] text-ink">{screen.text}</p>
          <ActionButton href={screen.primary.href} tone="primary" icon={screen.primary.icon} className="absolute top-[559px] left-[24px] h-[50px] w-[482px]">
            {screen.primary.label}
          </ActionButton>
          <ActionButton
            href={screen.secondary.href}
            tone="outline-accent"
            icon={screen.secondary.icon}
            className="absolute top-[624px] left-[24px] h-[49px] w-[482px]"
          >
            {screen.secondary.label}
          </ActionButton>
        </section>
      </div>
    </>
  );
}
