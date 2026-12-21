import clsx from "clsx";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostDraft, type PostVariant } from "@/lib/domain";
import { EditorHeader } from "./EditorHeader";
import { InstagramPreview, LinkedInPreview } from "./NetworkPreview";
import { PostStepper } from "./PostStepper";
import { chosenOption, draftSteps, type DraftState, NETWORK_LOCATIVE, TIMELINE, variantHref, variantText, withState } from "./routes";

/**
 * "18 / Úprava varianty" (Figma 4:19): pick one of the prepared captions for a variant.
 * The caption in use sits on a plain card with an outlined button; the alternatives are
 * tinted with a primary button. Choosing one returns to the variant with ?text=.
 */
export function TextChoice({ draft, variant, state }: { draft: PostDraft; variant: PostVariant; state: DraftState }) {
  const options = variant.textOptions ?? [];
  const current = chosenOption(variant, state.text) ?? options[0]?.id;
  const others = draft.variants.filter((item) => item.network !== variant.network);
  const profile = draft.profile[variant.network] ?? { name: draft.brand, detail: "" };
  const caption = variantText(variant, state.text);

  return (
    <>
      <EditorHeader
        backHref={variantHref(variant.network, "", state)}
        backLabel="Zpět do editoru"
        title="Upravit text"
        subtitle={`${NETWORK_LABEL[variant.network]}    /    ${draft.title}`}
      />
      <PostStepper
        className="mt-[15px]"
        steps={draftSteps(draft, { content: "Úprava textu", active: 1, state })}
        active={1}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[20px] flex gap-[71px]">
        <section
          aria-labelledby="volba-textu"
          className="relative h-[710px] w-[757px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
        >
          <h2
            id="volba-textu"
            className="absolute top-[31px] left-[31px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
          >
            Vyber verzi pro {POST_FORMAT_LABEL[variant.format]}
          </h2>
          {others.length > 0 && (
            <p className="absolute top-[70px] left-[31px] text-[16px] leading-[22px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">
              Na {others.map((item) => NETWORK_LOCATIVE[item.network]).join(" a ")} zůstane původní text.
            </p>
          )}
          <ul>
            {options.map((option, i) => {
              const inUse = option.id === current;
              return (
                <li
                  key={option.id}
                  className={clsx("absolute left-[31px] h-[238px] w-[693px] rounded-[16px]", inUse ? "bg-well" : "bg-hint")}
                  style={{ top: 126 + i * 264 }}
                >
                  <h3 className="absolute top-[20px] left-[23px] text-[19px] leading-[26px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                    {option.title}
                  </h3>
                  <p className="absolute top-[65px] left-[23px] w-[640px] text-[17px] leading-[27px] font-medium tracking-[-0.014em] text-text">
                    {option.text}
                  </p>
                  <Link
                    href={variantHref(variant.network, "", { ...state, text: option.id === options[0]?.id ? undefined : option.id })}
                    className={clsx(
                      "absolute top-[167px] left-[23px] flex h-[44px] w-[221px] items-center justify-center gap-[8px] rounded-[12px] text-[15px] leading-[21px] tracking-[-0.014em] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                      inUse
                        ? "border border-line bg-paper font-semibold text-ink transition-colors duration-200 hover:bg-hint"
                        : "bg-primary font-bold text-on-primary shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06]",
                    )}
                  >
                    <CheckIcon strokeWidth={inUse ? 1.425 : 1.6875} />
                    {option.action}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="shrink-0">
          {variant.network === "linkedin" ? (
            <LinkedInPreview profile={profile} text={caption} media={draft.media} />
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
