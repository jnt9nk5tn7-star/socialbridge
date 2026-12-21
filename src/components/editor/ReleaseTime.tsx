import clsx from "clsx";
import Link from "next/link";
import { ClockIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostDraft, type PostVariant, type PublishPlan } from "@/lib/domain";
import { EditorHeader } from "./EditorHeader";
import { InstagramPreview, LinkedInPreview } from "./NetworkPreview";
import { PostStepper } from "./PostStepper";
import { draftSteps, type DraftState, TERMS, timeHref, TIMELINE, variantsCount, variantText, variantTime, withState } from "./routes";
import { adviceFor } from "./schedule";

/**
 * "41 / Čas na Instagramu", "42 / Čas na LinkedInu" (Figma 6:2125, 6:2126): the variant's
 * current time and six times to pick from, the recommended one outlined. Picking a time
 * opens "Kontrola termínů" with it; the preview stays on the right.
 */
export function ReleaseTime({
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
  const current = variantTime(variant, state);
  const advice = adviceFor(plan, variant.network, variant.time);
  const profile = draft.profile[variant.network] ?? { name: draft.brand, detail: "" };
  const caption = variantText(variant, state.text);

  return (
    <>
      <EditorHeader
        backHref={withState(TERMS, state)}
        backLabel="Zpět na doporučené časy"
        title="Čas vydání"
        subtitle={`${draft.title}    /    ${NETWORK_LABEL[variant.network]}`}
      />
      <PostStepper
        className="mt-[15px]"
        steps={draftSteps(draft, {
          content: variantsCount(draft.variants.length),
          terms: NETWORK_LABEL[variant.network],
          active: 2,
          state,
        })}
        active={2}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[20px] flex gap-[68px]">
        <section
          aria-labelledby="cas-vydani"
          className="relative h-[710px] w-[760px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
        >
          <div className="absolute top-[32px] left-[31px] flex h-[52px] w-[693px] items-center gap-[14px]">
            <NetworkBadge network={variant.network} size={36} />
            <h2 id="cas-vydani" className="text-[21px] leading-[29px] font-bold tracking-[-0.025em] whitespace-pre text-ink">
              {`${NETWORK_LABEL[variant.network]}   /   ${POST_FORMAT_LABEL[variant.format]}`}
            </h2>
          </div>
          <span aria-hidden="true" className="absolute top-[108px] left-[31px] h-px w-[695px] bg-line" />
          <p className="absolute top-[139px] left-[31px] text-[26px] leading-[36px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            {longDate(fromKey(draft.date), true)}
          </p>
          <p className="absolute top-[183px] left-[31px] text-[16px] leading-[22px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">
            Časy platí pro Prahu (SEČ). Druhá síť si ponechá svůj termín.
          </p>
          <p className="absolute top-[260px] left-[31px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-text">
            Aktuální čas
          </p>
          <p className="absolute top-[287px] left-[31px] text-[44px] leading-[60px] font-bold tracking-[-0.038em] whitespace-nowrap text-primary">
            {current}
          </p>
          <h3 className="absolute top-[399px] left-[31px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
            Vyber čas vydání
          </h3>
          <ul aria-label="Vyber čas vydání">
            {advice.slots.map((slot, i) => (
              <li key={slot} className="absolute" style={{ left: 31 + (i % 3) * 235, top: 448 + Math.floor(i / 3) * 68 }}>
                <Link
                  href={withState(`${TERMS}/kontrola`, state, { [variant.network]: slot })}
                  aria-current={slot === current ? "true" : undefined}
                  className={clsx(
                    "flex h-[55px] w-[220px] items-center justify-center gap-[8px] rounded-[12px] bg-hint text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-primary transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    slot === advice.time && "border-[1.5px] border-primary",
                  )}
                >
                  <ClockIcon size={18} strokeWidth={1.10833} />
                  {slot}
                  {slot === advice.time && <span className="sr-only"> (doporučeno)</span>}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={timeHref(variant.network, state, "proc")}
            className="absolute top-[604px] left-[31px] flex h-[44px] w-[286px] items-center justify-center rounded-[10px] bg-hint text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-nowrap text-primary transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {`Proč doporučujeme ${advice.time}?`}
          </Link>
        </section>

        <div className="shrink-0">
          {variant.network === "linkedin" ? (
            <LinkedInPreview width={466} mediaHeight={452} profile={profile} text={caption} media={draft.media} />
          ) : (
            <InstagramPreview
              width={466}
              mediaHeight={483}
              profile={profile}
              text={caption}
              media={draft.media}
              duration={variant.duration}
            />
          )}
        </div>
      </div>
    </>
  );
}
