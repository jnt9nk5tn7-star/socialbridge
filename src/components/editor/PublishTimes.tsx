import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, type PostDraft, type PublishPlan } from "@/lib/domain";
import { FlowButton, FlowHeader, HeaderAction, HourChart, Panel, StatusChip, VariantIdentity } from "./parts";
import { PostStepper } from "./PostStepper";
import {
  byTime,
  draftSteps,
  type DraftState,
  TERMS,
  timeHref,
  TIMELINE,
  variantHref,
  variantsCount,
  variantTime,
  withState,
} from "./routes";
import { adviceFor } from "./schedule";

/**
 * "O01 / Výběr času vydání" (Figma 24:3034): "Kdy příspěvek vydat?" puts each variant's
 * recommended time next to the chosen one, with the median rate by hour behind it.
 */
export function PublishTimes({ draft, plan, state }: { draft: PostDraft; plan: PublishPlan; state: DraftState }) {
  const variants = byTime(draft.variants, state);
  const recommended = Object.fromEntries(
    variants.map((variant) => [variant.network, adviceFor(plan, variant.network, variant.time).time]),
  );

  return (
    <>
      <FlowHeader
        backHref={variantHref(draft.variants[0].network, "", state)}
        backLabel="Zpět do editoru"
        title="Kdy příspěvek vydat?"
        subtitle={`${draft.title}    /    ${longDate(fromKey(draft.date))}    /    Praha, SEČ`}
      >
        {/* Keeping one's own times leads to the approval request, which comes with the approval screens. */}
        <HeaderAction tone="secondary" x={941} y={110} width={204} height={46}>
          Ponechat moje časy
        </HeaderAction>
        <HeaderAction tone="primary" href={withState(`${TERMS}/kontrola`, state, recommended)} x={1159} y={110} width={233} height={46}>
          Použít oba návrhy
        </HeaderAction>
      </FlowHeader>
      <PostStepper
        className="mt-[17px]"
        steps={draftSteps(draft, { content: variantsCount(draft.variants.length), terms: "Vybrat časy", active: 2, state })}
        active={2}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[21px] flex gap-[20px]">
        {variants.map((variant) => {
          const advice = adviceFor(plan, variant.network, variant.time);
          const profile = draft.profile[variant.network]?.name ?? draft.brand;
          return (
            <Panel key={variant.network} label={NETWORK_LABEL[variant.network]} className="h-[607px] w-[662px]">
              <VariantIdentity variant={variant} profile={profile} className="absolute top-[21px] left-[25px]" />
              <StatusChip tone="idle" className="absolute top-[31px] left-[488px]">
                Modelový odhad
              </StatusChip>
              <span aria-hidden="true" className="absolute top-[94px] left-[25px] h-px w-[610px] bg-line" />
              <p className="absolute top-[120px] left-[25px] text-[12px] leading-[17px] font-bold tracking-[0.05em] whitespace-nowrap text-primary">
                DOPORUČENÝ ČAS
              </p>
              <p className="absolute top-[147px] left-[23px] text-[49px] leading-[67px] font-bold tracking-[-0.038em] whitespace-nowrap text-primary">
                {advice.time}
              </p>
              <p className="absolute top-[124px] left-[355px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap text-muted">
                Vybraný čas
              </p>
              <p className="absolute top-[154px] left-[355px] text-[28px] leading-[38px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
                {variantTime(variant, state)}
              </p>
              <FlowButton
                href={timeHref(variant.network, state)}
                tone="secondary"
                className="absolute top-[152px] left-[509px] h-[39px] w-[124px]"
              >
                Změnit
              </FlowButton>
              <p className="absolute top-[221px] left-[26px] w-[606px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">
                {advice.reason}
              </p>
              <div className="absolute top-[284px] left-[24px] h-[199px] w-[612px] rounded-[14px] bg-well">
                <h3 className="absolute top-[13px] left-[16px] text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">
                  {`Míra ${advice.metric} podle hodiny vydání`}
                </h3>
                <HourChart
                  hours={advice.hours}
                  best={advice.time}
                  scale={advice.scale.compact}
                  size="compact"
                  className="top-[41px] left-[13px]"
                />
              </div>
              <FlowButton
                href={timeHref(variant.network, state, "proc")}
                tone="secondary"
                className="absolute top-[513px] left-[24px] h-[46px] w-[209px]"
              >
                Proč tento čas?
              </FlowButton>
              <FlowButton
                href={withState(`${TERMS}/kontrola`, state, { [variant.network]: advice.time })}
                tone="hint"
                className="absolute top-[513px] left-[391px] h-[46px] w-[244px]"
              >
                {`Použít ${advice.time}`}
              </FlowButton>
            </Panel>
          );
        })}
      </div>

      <Panel label="Jak doporučení vzniklo" radius={15} className="mt-[17px] h-[91px] w-full tracking-[-0.01em]">
        <h2 className="absolute top-[19px] left-[22px] text-[16px] leading-[22px] font-bold whitespace-nowrap text-ink">
          Jak doporučení vzniklo
        </h2>
        <p className="absolute top-[47px] left-[22px] w-[1252px] text-[14px] leading-[20px] font-medium text-muted">
          Stejný profil, formát a den v týdnu za posledních 180 dní. Výsledky porovnáváme po 72 hodinách. Jde o ukázková data.
        </p>
      </Panel>
    </>
  );
}
