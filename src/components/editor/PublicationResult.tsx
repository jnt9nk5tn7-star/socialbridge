import { NETWORK_LABEL, type PostDraft, type PostFormat, type PublicationReview, type PublishPlan, type VariantResult } from "@/lib/domain";
import { ArrowLink, FlowButton, FlowHeader, HeaderAction, Panel, percent, points, StatusChip, VariantIdentity } from "./parts";
import { PostStepper } from "./PostStepper";
import {
  BRAND_RESULTS,
  byTime,
  CONTENT_COMPARE,
  draftSteps,
  type DraftState,
  publicationHref,
  timeHref,
  TIMELINE,
  variantsCount,
  variantTime,
  withState,
} from "./routes";

const METRIC_LABEL: Record<VariantResult["metric"], string> = { clicks: "Míra prokliku", saves: "Míra uložení" };

/** "Porovnat další Reels": the format in the plural. */
const FORMAT_PLURAL: Record<PostFormat, string> = {
  photo: "fotky",
  carousel: "karusely",
  reel: "Reels",
  video: "videa",
  story: "příběhy",
  text: "textové příspěvky",
};

/** The meters are 355 px wide and end at 5 % (71 px per percentage point, as drawn). */
const METER_WIDTH = 355;
const METER_MAX = 5;

function rate(result: VariantResult) {
  return Math.round((result.count / result.base) * 1000) / 10;
}

function count(value: number) {
  return value.toLocaleString("cs-CZ");
}

/** "420 kliknutí ze 14 000 zobrazení", "1 380 uložení z dosahu 30 000" */
function basis(result: VariantResult) {
  return result.metric === "clicks"
    ? `${count(result.count)} kliknutí ze ${count(result.base)} zobrazení`
    : `${count(result.count)} uložení z dosahu ${count(result.base)}`;
}

/** "9:00" from "09:00", as the prototype writes advised times in sentences. */
function spokenTime(time: string) {
  return time.replace(/^0/, "");
}

function Meter({ label, value, fill, top }: { label: string; value: number; fill: string; top: number }) {
  const width = Math.min(METER_WIDTH, (value / METER_MAX) * METER_WIDTH);
  return (
    <>
      <p className="absolute left-[23px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text" style={{ top }}>
        {label}
      </p>
      <span aria-hidden="true" className="absolute left-[178px] h-[13px] w-[355px] rounded-[5px] bg-[var(--meter-track)]" style={{ top: top + 3 }}>
        <span className="absolute inset-y-0 left-0 rounded-[5px]" style={{ width, background: fill }} />
      </span>
      <p className="absolute left-[564px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink" style={{ top: top - 2 }}>
        {percent(value)}
      </p>
    </>
  );
}

/**
 * "O08 / Výsledek po 72 hodinách" (Figma 24:3041): each variant's main rate against the
 * profile's usual result, and what the comparison can and cannot tell.
 */
export function PublicationResult({
  draft,
  plan,
  review,
  state,
}: {
  draft: PostDraft;
  plan: PublishPlan;
  review: PublicationReview;
  state: DraftState;
}) {
  const variants = byTime(draft.variants, state);
  const timeline = withState(TIMELINE, state);
  const results = variants.flatMap((variant) => {
    const result = review.results.find((item) => item.network === variant.network);
    return result ? [{ variant, result }] : [];
  });
  const best = [...results].sort((a, b) => rate(b.result) - b.result.median.rate - (rate(a.result) - a.result.median.rate))[0];

  // As in the prototype, the stages before publication open the timeline and "Vydání" the publication day.
  const steps = draftSteps(draft, { content: variantsCount(draft.variants.length), active: 5, state }).map((step, i) => {
    if (i === 4) return { ...step, href: publicationHref("first", state) };
    if (i === 5) return { ...step, detail: "Vyhodnoceno" };
    return { ...step, href: timeline };
  });

  return (
    <>
      <FlowHeader
        backHref={publicationHref("both", state)}
        backLabel="Zpět na den vydání"
        title="Výsledek po 72 hodinách"
        subtitle={`${draft.title}    /    Modelový výsledek ${variants.length === 2 ? "obou" : "všech"} variant`}
      >
        <HeaderAction tone="primary" href={BRAND_RESULTS} x={1180} y={110} width={211} height={45}>
          Výsledky značky
        </HeaderAction>
      </FlowHeader>
      <PostStepper className="mt-[17px]" steps={steps} active={5} fullHref={timeline} />

      <div className="mt-[21px] flex gap-[20px]">
        {results.map(({ variant, result }) => {
          const value = rate(result);
          const delta = Math.round((value - result.median.rate) * 10) / 10;
          const advised = plan.advice[variant.network]?.time;
          return (
            <Panel key={variant.network} label={NETWORK_LABEL[variant.network]} className="h-[501px] w-[662px]">
              <VariantIdentity
                variant={variant}
                profile={draft.profile[variant.network]?.name ?? draft.brand}
                className="absolute top-[23px] left-[24px]"
              />
              <p className="absolute top-[38px] left-[551px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
                {variantTime(variant, state)}
              </p>
              <span aria-hidden="true" className="absolute top-[97px] left-[24px] h-px w-[608px] bg-line" />
              <p className="absolute top-[128px] left-[24px] text-[16px] leading-[22px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text">
                {METRIC_LABEL[result.metric]}
              </p>
              <p className="absolute top-[163px] left-[23px] text-[45px] leading-[61px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
                {percent(value)}
              </p>
              <StatusChip tone={delta < 0 ? "draft" : "done"} className="absolute top-[179px] left-[191px]">
                {points(delta)}
              </StatusChip>
              <p className="absolute top-[238px] left-[25px] w-[576px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
                {basis(result)}
              </p>
              <Meter label="Tento příspěvek" value={value} fill="var(--primary)" top={307} />
              <Meter label={result.median.label} value={result.median.rate} fill="var(--meter-median)" top={361} />
              {advised && (
                <ArrowLink href={timeHref(variant.network, state, "proc")} className="absolute top-[430px] left-[23px]">
                  {`Proč jsme navrhli ${spokenTime(advised)}`}
                </ArrowLink>
              )}
            </Panel>
          );
        })}
      </div>

      <Panel label="Co otestovat příště" className="mt-[21px] h-[183px] w-[1344px]">
        <h2 className="absolute top-[23px] left-[24px] text-[21px] leading-[29px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
          Co otestovat příště
        </h2>
        <p className="absolute top-[70px] left-[24px] w-[865px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-text">
          {review.nextTest}
        </p>
        <FlowButton tone="primary" href={CONTENT_COMPARE} className="absolute top-[44px] left-[1002px] h-[44px] w-[312px]">
          {`Porovnat další ${FORMAT_PLURAL[best?.variant.format ?? "reel"]}`}
        </FlowButton>
        <FlowButton tone="secondary" href={timeline} className="absolute top-[99px] left-[1002px] h-[44px] w-[312px]">
          Zpět na osu
        </FlowButton>
      </Panel>
    </>
  );
}
