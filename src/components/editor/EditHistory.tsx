import clsx from "clsx";
import { fromKey, weekdayShortDate } from "@/lib/calendar";
import type { DraftChange, PostDraft } from "@/lib/domain";
import { ArrowLink, FlowButton, FlowHeader, HeaderAction, Panel, StatusChip, VariantIdentity } from "./parts";
import { type DraftState, HISTORY_TEXTS, NEW_POST, TIMELINE, variantText, variantTime, withState } from "./routes";

/**
 * The two variants of "Aktuální verze" are laid out as in the prototype: the Instagram caption
 * in 17 px, the LinkedIn text in 16 px, each with its time under it.
 */
const CURRENT_SLOTS = [
  { row: 87, text: 164, textClass: "w-[469px] text-[17px] leading-[25px]", time: 285, line: 350 },
  { row: 386, text: 468, textClass: "w-[473px] text-[16px] leading-[23px]", time: 610 },
];

/**
 * "O11 / Historie verzí" (Figma 24:3044): "Historie úprav" lists the draft's changes, newest
 * first, next to the current text and time of each variant.
 */
export function EditHistory({ draft, changes, state }: { draft: PostDraft; changes: DraftChange[]; state: DraftState }) {
  const textsHref = withState(HISTORY_TEXTS, state);
  const linkTo: Record<DraftChange["link"]["to"], string | undefined> = {
    timeline: withState(TIMELINE, state),
    texts: textsHref,
    brief: withState(NEW_POST, state),
    // The result's detail comes with the results screens.
    result: undefined,
  };
  const withOptions = draft.variants.find((variant) => variant.textOptions);

  return (
    <>
      <FlowHeader
        backHref={withState(TIMELINE, state)}
        backLabel="Zpět na časovou osu"
        title="Historie úprav"
        subtitle={`${draft.title}    /    Všechny varianty`}
      >
        <HeaderAction tone="primary" href={withState(TIMELINE, state)} x={1176} y={110} width={216} height={45}>
          Zobrazit celou osu
        </HeaderAction>
      </FlowHeader>

      <div className="mt-[31px] flex gap-[21px]">
        <Panel label="Záznam změn" className="h-[790px] w-[791px]">
          <h2 className="absolute top-[24px] left-[25px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            Záznam změn
          </h2>
          <StatusChip tone="idle" className="absolute top-[26px] left-[590px]">
            Modelový průběh
          </StatusChip>
          <span aria-hidden="true" className="absolute top-[83px] left-[26px] h-px w-[737px] bg-line" />
          <span
            aria-hidden="true"
            className="absolute top-[148px] left-[152px] w-[2px] bg-line"
            style={{ height: Math.max(changes.length - 1, 0) * 159 - 12 }}
          />
          <ol>
            {changes.map((change, i) => {
              const top = 117 + i * 159;
              return (
                <li key={`${change.title}-${i}`}>
                  <p
                    className="absolute left-[26px] text-[14px] leading-[20px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted"
                    style={{ top: top + 4 }}
                  >
                    {change.date ? weekdayShortDate(fromKey(change.date)) : "Teď"}
                  </p>
                  <span
                    className={clsx(
                      "absolute left-[138px] flex size-[30px] items-center justify-center rounded-[15px] text-[14px] leading-[19px] font-bold tracking-[-0.01em]",
                      i === 0 ? "bg-primary text-on-primary" : "bg-hint text-primary",
                    )}
                    style={{ top }}
                  >
                    {changes.length - i}
                  </span>
                  <h3
                    className="absolute left-[194px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink"
                    style={{ top }}
                  >
                    {change.title}
                  </h3>
                  <p
                    className="absolute left-[194px] w-[528px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text"
                    style={{ top: top + 36 }}
                  >
                    {change.text}
                  </p>
                  <ArrowLink href={linkTo[change.link.to]} className="absolute left-[194px]" style={{ top: top + 92 }}>
                    {change.link.label}
                  </ArrowLink>
                  {i < changes.length - 1 && (
                    <span aria-hidden="true" className="absolute left-[194px] h-px w-[562px] bg-line" style={{ top: top + 134 }} />
                  )}
                </li>
              );
            })}
          </ol>
        </Panel>

        <Panel label="Aktuální verze" className="h-[790px] w-[532px]">
          <h2 className="absolute top-[26px] left-[24px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            Aktuální verze
          </h2>
          {draft.variants.slice(0, CURRENT_SLOTS.length).map((variant, i) => {
            const slot = CURRENT_SLOTS[i];
            return (
              <div key={variant.network}>
                <VariantIdentity
                  variant={variant}
                  profile={draft.profile[variant.network]?.name ?? draft.brand}
                  className="absolute left-[24px]"
                  style={{ top: slot.row }}
                />
                <p
                  className={clsx("absolute left-[24px] font-medium tracking-[-0.01em] text-text", slot.textClass)}
                  style={{ top: slot.text }}
                >
                  {variantText(variant, state.text)}
                </p>
                <p
                  className="absolute left-[24px] text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink"
                  style={{ top: slot.time }}
                >
                  {variantTime(variant, state)}
                </p>
                {slot.line && <span aria-hidden="true" className="absolute left-[24px] h-px w-[477px] bg-line" style={{ top: slot.line }} />}
              </div>
            );
          })}
          {withOptions && (
            <FlowButton href={textsHref} tone="hint" className="absolute top-[700px] left-[24px] h-[51px] w-[480px]">
              {`Porovnat texty ${withOptions.format === "reel" ? "Reelu" : "příspěvku"}`}
            </FlowButton>
          )}
        </Panel>
      </div>
    </>
  );
}
