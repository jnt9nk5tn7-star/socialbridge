import { fromKey, longDate, weekdayShortDate } from "@/lib/calendar";
import type { PostDraft, PublishPlan } from "@/lib/domain";
import { FlowButton, FlowHeader, HeaderAction, Panel, VariantIdentity } from "./parts";
import { PostStepper } from "./PostStepper";
import { byTime, draftSteps, type DraftState, REQUEST, TERMS, timeHref, TIMELINE, variantsCount, variantTime, withState } from "./routes";
import { adviceFor, hourWindow } from "./schedule";

/** "JČ" from "Jakub Čech": the approver's avatar. */
function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * "O02 / Kontrola termínů" (Figma 24:3035): both variants on the day's timeline with their
 * recommended window, and who approves them next. Sending for approval comes with the
 * approval screens.
 */
export function TimeReview({ draft, plan, state }: { draft: PostDraft; plan: PublishPlan; state: DraftState }) {
  const date = fromKey(draft.date);
  const variants = byTime(draft.variants, state);
  const deadline = `${weekdayShortDate(fromKey(plan.decideBy.date))} do ${plan.decideBy.time}`;

  return (
    <>
      <FlowHeader
        backHref={withState(TERMS, state)}
        backLabel="Zpět na doporučené časy"
        title="Kontrola termínů"
        subtitle={`${draft.title}    /    ${draft.campaign}    /    Časy pro Prahu, SEČ`}
      >
        <HeaderAction tone="secondary" href={withState(TERMS, state)} x={967} y={111} width={178} height={45}>
          Upravit termíny
        </HeaderAction>
        <HeaderAction tone="primary" href={withState(REQUEST, state)} x={1158} y={111} width={234} height={45}>
          {"Ke schválení  →"}
        </HeaderAction>
      </FlowHeader>
      <PostStepper
        className="mt-[17px]"
        steps={draftSteps(draft, { content: variantsCount(draft.variants.length), terms: "Vybráno", active: 2, state })}
        active={2}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[21px] flex gap-[20px]">
        <Panel label="Termíny vydání" className="h-[706px] w-[819px]">
          <h2 className="absolute top-[28px] left-[25px] text-[25px] leading-[34px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            {longDate(date)}
          </h2>
          <p className="absolute top-[73px] left-[26px] w-[726px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-muted">
            {variants.length > 1 ? "Oba termíny jsou připravené." : "Termín je připravený."} Vydání povolí až schvalovatel.
          </p>
          <span aria-hidden="true" className="absolute top-[177px] left-[89px] w-[2px] bg-line" style={{ height: 296 }} />
          <ol>
            {variants.map((variant, i) => {
              const top = 147 + i * 202;
              const advice = adviceFor(plan, variant.network, variant.time);
              const profile = draft.profile[variant.network]?.name ?? draft.brand;
              return (
                <li key={variant.network}>
                  <p
                    className="absolute left-[24px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink"
                    style={{ top: top + 27 }}
                  >
                    {variantTime(variant, state)}
                  </p>
                  <span
                    className="absolute left-[75px] flex size-[31px] items-center justify-center rounded-[15.5px] bg-hint text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-primary"
                    style={{ top: top + 23 }}
                  >
                    {i + 1}
                  </span>
                  <div className="absolute left-[128px] h-[175px] w-[663px] rounded-[15px] bg-well" style={{ top }}>
                    <VariantIdentity variant={variant} profile={profile} className="absolute top-[16px] left-[18px]" />
                    <FlowButton
                      href={timeHref(variant.network, state)}
                      tone="secondary"
                      className="absolute top-[19px] left-[501px] h-[39px] w-[143px]"
                    >
                      Upravit čas
                    </FlowButton>
                    <span aria-hidden="true" className="absolute top-[84px] left-[18px] h-px w-[621px] bg-line" />
                    <dl className="tracking-[-0.01em] whitespace-nowrap">
                      <dt className="absolute top-[106px] left-[18px] text-[14px] leading-[20px] font-medium text-muted">Doporučené okno</dt>
                      <dd className="absolute top-[130px] left-[18px] text-[16px] leading-[22px] font-bold text-ink">
                        {hourWindow(advice.time)}
                      </dd>
                      <dt className="absolute top-[106px] left-[291px] text-[14px] leading-[20px] font-medium text-muted">Podklad</dt>
                      <dd className="absolute top-[130px] left-[291px] text-[16px] leading-[22px] font-bold text-ink">{advice.basis}</dd>
                    </dl>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="absolute top-[557px] left-[25px] h-[115px] w-[766px] rounded-[14px] bg-mint tracking-[-0.01em]">
            <p className="absolute top-[17px] left-[19px] text-[17px] leading-[23px] font-bold whitespace-nowrap text-ink">
              Kontrola termínů prošla
            </p>
            <p className="absolute top-[49px] left-[19px] w-[718px] text-[15px] leading-[22px] font-medium text-text">
              {`Schválení je naplánované na ${weekdayLong(plan.decideBy.date)} do ${plan.decideBy.time}. ${
                variants.length > 1 ? "Obě varianty mají" : "Varianta má"
              } před vydáním dostatečnou rezervu.`}
            </p>
          </div>
        </Panel>

        <Panel label="Další krok" className="h-[706px] w-[505px]">
          <p className="absolute top-[29px] left-[24px] text-[12px] leading-[17px] font-bold tracking-[0.05em] whitespace-nowrap text-primary">
            DALŠÍ KROK
          </p>
          <h2 className="absolute top-[64px] left-[24px] text-[23px] leading-[32px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            {variants.length > 1 ? "Kontrola obou variant" : "Kontrola varianty"}
          </h2>
          <span className="absolute top-[124px] left-[25px] flex size-[46px] items-center justify-center rounded-[23px] bg-espresso text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-white">
            {initials(draft.approver)}
          </span>
          <p className="absolute top-[124px] left-[85px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">
            {draft.approver}
          </p>
          <p className="absolute top-[150px] left-[85px] w-[350px] text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-muted">
            {plan.approverRole}
          </p>
          <span aria-hidden="true" className="absolute top-[205px] left-[24px] h-px w-[455px] bg-line" />
          <p className="absolute top-[242px] left-[25px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted">
            Termín rozhodnutí
          </p>
          <p className="absolute top-[273px] left-[25px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            {deadline}
          </p>
          <p className="absolute top-[350px] left-[25px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted">
            Co se stane po schválení
          </p>
          <p className="absolute top-[390px] left-[25px] w-[445px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-text">
            Každá síť má svůj termín. Když se jedna varianta vrátí k úpravě, druhá může vyjít podle plánu.
          </p>
          <FlowButton tone="primary" href={withState(REQUEST, state)} className="absolute top-[549px] left-[23px] h-[48px] w-[456px]">
            Zkontrolovat žádost
          </FlowButton>
          <FlowButton href={withState(TERMS, state)} tone="secondary" className="absolute top-[611px] left-[23px] h-[44px] w-[456px]">
            Zpět k doporučení
          </FlowButton>
        </Panel>
      </div>
    </>
  );
}

const WEEKDAY_ACCUSATIVE = ["pondělí", "úterý", "středu", "čtvrtek", "pátek", "sobotu", "neděli"];

/** "na čtvrtek": the weekday in the accusative. */
function weekdayLong(key: string) {
  return WEEKDAY_ACCUSATIVE[(fromKey(key).getDay() + 6) % 7];
}
