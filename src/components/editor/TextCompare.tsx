import { NETWORK_LABEL, type PostDraft, type PostVariant } from "@/lib/domain";
import { FlowButton, FlowHeader, HeaderAction, Panel } from "./parts";
import { type DraftState, HISTORY, variantHref, variantText, withState } from "./routes";

/**
 * "O12 / Porovnání textů" (Figma 24:3045): "Porovnat texty Reelu" sets the caption versions
 * side by side with what each one changes; using one opens the editor with it.
 */
export function TextCompare({ draft, variant, state }: { draft: PostDraft; variant: PostVariant; state: DraftState }) {
  const options = variant.textOptions ?? [];
  const first = options[0]?.id;

  return (
    <>
      <FlowHeader
        backHref={withState(HISTORY, state)}
        backLabel="Zpět do historie"
        title={`Porovnat texty ${variant.format === "reel" ? "Reelu" : "příspěvku"}`}
        subtitle={`${draft.title}    /    ${NETWORK_LABEL[variant.network]}    /    Návrhy ${draft.authorGenitive}`}
      >
        <HeaderAction tone="secondary" href={withState(HISTORY, state)} x={1180} y={111} width={212} height={44}>
          Zpět do historie
        </HeaderAction>
      </FlowHeader>

      <div className="mt-[33px] flex gap-[20px]">
        {options.map((option, i) => (
          <Panel key={option.id} label={option.title} className="h-[532px] w-[662px]">
            <p className="absolute top-[26px] left-[24px] text-[12px] leading-[17px] font-bold tracking-[0.05em] whitespace-nowrap text-primary">
              {`NÁVRH ${String(i + 1).padStart(2, "0")}`}
            </p>
            <h2 className="absolute top-[65px] left-[24px] text-[23px] leading-[32px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
              {option.title}
            </h2>
            <div className="absolute top-[128px] left-[24px] h-[155px] w-[612px] rounded-[13px] bg-well">
              <p className="absolute top-[19px] left-[18px] w-[574px] text-[18px] leading-[27px] font-medium tracking-[-0.023em] text-text">
                {option.text}
              </p>
            </div>
            <p className="absolute top-[313px] left-[24px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted">
              Co se mění
            </p>
            <p className="absolute top-[349px] left-[24px] w-[600px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-text">
              {option.note}
            </p>
            <FlowButton
              href={variantHref(variant.network, "", { ...state, text: option.id === first ? undefined : option.id })}
              tone="primary"
              className="absolute top-[447px] left-[24px] h-[51px] w-[612px]"
            >
              {option.action}
            </FlowButton>
          </Panel>
        ))}
      </div>

      <Panel label="Právě použitý text" className="mt-[21px] h-[229px] w-full tracking-[-0.01em]">
        <h2 className="absolute top-[22px] left-[25px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
          Právě použitý text
        </h2>
        <p className="absolute top-[67px] left-[25px] w-[1232px] text-[17px] leading-[25px] font-medium text-text">
          {variantText(variant, state.text)}
        </p>
        <p className="absolute top-[165px] left-[25px] w-[1230px] text-[15px] leading-[22px] font-medium text-muted">
          {`${options.length === 2 ? "Tyto dvě varianty mění" : "Tyto varianty mění"} jen ${NETWORK_LABEL[variant.network]}. Po odeslání ke schválení je tu obsah pouze ke čtení.`}
        </p>
      </Panel>
    </>
  );
}
