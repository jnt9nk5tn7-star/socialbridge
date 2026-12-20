import { POST_FORMAT_LABEL, type PostDraft, type PostVariant, type PublishPlan } from "@/lib/domain";
import { FlowHeader, HeaderAction, HourChart, Panel, StatusChip, VariantIdentity } from "./parts";
import { PostStepper } from "./PostStepper";
import { draftSteps, type DraftState, TERMS, TIMELINE, variantsCount, variantTime, withState } from "./routes";
import { adviceFacts, adviceFor, adviceSubtitle } from "./schedule";

/**
 * "O03 / Proč zveřejnit Reel v 19:00", "O04 / Proč zveřejnit fotku v 9:00" (Figma 24:3036,
 * 24:3037): the median rate of the profile's Friday posts by hour, how much the recommended
 * hour beats the current one, and how to read it.
 */
export function TimeAdvice({
  draft,
  variant,
  plan,
  state,
}: {
  draft: PostDraft;
  variant: PostVariant;
  plan: PublishPlan;
  state: DraftState;
}) {
  const advice = adviceFor(plan, variant.network, variant.time);
  const current = variantTime(variant, state);
  const facts = adviceFacts(advice, current);
  const profile = draft.profile[variant.network]?.name ?? draft.brand;
  const sections = [
    { title: "Co porovnáváme", text: advice.compared },
    { title: "Jak počítáme výsledek", text: advice.method },
    { title: `Proč navrhujeme ${advice.time}`, text: facts.why },
  ];

  return (
    <>
      <FlowHeader
        backHref={withState(TERMS, state)}
        backLabel="Zpět k časům"
        title={`Proč právě ${advice.time}?`}
        subtitle={adviceSubtitle(draft, variant.network, POST_FORMAT_LABEL[variant.format])}
      >
        <HeaderAction tone="secondary" href={withState(TERMS, state)} x={972} y={111} width={171} height={45}>
          Zpět k časům
        </HeaderAction>
        <HeaderAction
          tone="primary"
          href={withState(`${TERMS}/kontrola`, state, { [variant.network]: advice.time })}
          x={1158}
          y={111}
          width={234}
          height={45}
        >
          {`Použít ${advice.time}`}
        </HeaderAction>
      </FlowHeader>
      <PostStepper
        className="mt-[17px]"
        steps={draftSteps(draft, { content: variantsCount(draft.variants.length), terms: "Doporučení", active: 2, state })}
        active={2}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[21px] flex gap-[20px]">
        <Panel label="Výkon podle hodin" className="h-[706px] w-[818px]">
          <VariantIdentity variant={variant} profile={profile} className="absolute top-[22px] left-[26px]" />
          <StatusChip tone="active" className="absolute top-[33px] left-[602px]">
            {"Pátky  ·  180 dní"}
          </StatusChip>
          <span aria-hidden="true" className="absolute top-[99px] left-[25px] h-px w-[766px] bg-line" />
          <h2 className="absolute top-[129px] left-[26px] text-[23px] leading-[32px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            {`Míra ${advice.metric} po 72 hodinách`}
          </h2>
          <p className="absolute top-[170px] left-[26px] w-[740px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
            Medián pro každý časový interval. Pod sloupcem je počet příspěvků.
          </p>
          <HourChart hours={advice.hours} best={advice.time} scale={advice.scale.full} size="full" className="top-[236px] left-[28px]" />
          {facts.lift && (
            <div className="absolute top-[571px] left-[24px] h-[110px] w-[767px] rounded-[13px] bg-hint">
              <p className="absolute top-[17px] left-[18px] text-[28px] leading-[38px] font-bold tracking-[-0.038em] whitespace-nowrap text-primary">
                {facts.lift}
              </p>
              <p className="absolute top-[65px] left-[19px] w-[720px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">
                {`Rozdíl mezi hodinou od ${advice.time} a výchozím oknem od ${facts.baselineHour}.`}
              </p>
            </div>
          )}
        </Panel>

        <Panel label="Jak číst doporučení" className="h-[706px] w-[506px]">
          <h2 className="absolute top-[26px] left-[24px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            Jak číst doporučení
          </h2>
          {sections.map((section, i) => (
            <div key={section.title}>
              <h3
                className="absolute left-[24px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink"
                style={{ top: 89 + i * 147 }}
              >
                {section.title}
              </h3>
              <p
                className="absolute left-[24px] w-[450px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text"
                style={{ top: 120 + i * 147 }}
              >
                {section.text}
              </p>
            </div>
          ))}
          {facts.sample && (
            <div className="absolute top-[545px] left-[21px] h-[135px] w-[462px] rounded-[13px] bg-sand tracking-[-0.01em]">
              <p className="absolute top-[15px] left-[17px] text-[16px] leading-[22px] font-bold whitespace-nowrap text-amber">Malý vzorek</p>
              <p className="absolute top-[47px] left-[17px] w-[422px] text-[14px] leading-[20px] font-medium text-text">{facts.sample}</p>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
