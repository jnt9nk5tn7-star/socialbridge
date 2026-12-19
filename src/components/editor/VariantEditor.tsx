import clsx from "clsx";
import Link from "next/link";
import { ArrowUpRightIcon, BookmarkIcon, ClockIcon, PencilIcon, SmallTickIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { PrimaryButton } from "@/components/ui/Button";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostDraft, type PostVariant } from "@/lib/domain";
import { EditorHeader, SecondaryAction } from "./EditorHeader";
import { InstagramPreview, LinkedInPreview } from "./NetworkPreview";
import { PostStepper } from "./PostStepper";
import {
  byTime,
  draftSteps,
  type DraftState,
  NEW_POST,
  TERMS,
  timeHref,
  TIMELINE,
  variantHref,
  variantLabel,
  variantText,
  variantTime,
  withState,
} from "./routes";

/** How the attached file is described under its name: the video length, or "Fotografie". */
function fileDetail(variant: PostVariant) {
  return `${variant.file.size}   ·   ${variant.duration ?? "Fotografie"}`;
}

/**
 * "08 / Instagram · Reel" and "09 / LinkedIn · Fotka" (Figma 4:9, 4:10): one variant's text,
 * media and schedule on the left (783 px card), its live preview on the right.
 * `state` holds the caption picked in "Upravit text" and the chosen times, carried in the links.
 */
export function VariantEditor({ draft, variant, state }: { draft: PostDraft; variant: PostVariant; state: DraftState }) {
  const date = fromKey(draft.date);
  const caption = variantText(variant, state.text);
  const profile = draft.profile[variant.network] ?? { name: draft.brand, detail: "" };
  const fullHref = variantHref(variant.network, "nahled", state);

  return (
    <>
      <EditorHeader
        backHref={NEW_POST}
        backLabel="Zpět na zadání"
        title={draft.title}
        subtitle={`Kampaň ${draft.campaign}    /    ${longDate(date, true)}`}
        actionsTop={12}
        actions={
          <>
            <SecondaryAction
              href="/knihovna/koncepty"
              icon={<BookmarkIcon size={18} strokeWidth={2.2167} />}
              className="w-[175px] rounded-[12px] font-semibold tracking-[-0.014em] text-ink"
            >
              Uložit koncept
            </SecondaryAction>
            <PrimaryButton href={withState(TERMS, state)} icon={<ClockIcon size={18} strokeWidth={1.10833} />} className="w-[236px]">
              Vybrat termíny
            </PrimaryButton>
          </>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={draftSteps(draft, { content: NETWORK_LABEL[variant.network], active: 1, state })}
        active={1}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[20px] flex gap-[20px]">
        <section
          aria-labelledby="varianty"
          className="relative h-[710px] w-[783px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
        >
          <h2
            id="varianty"
            className="absolute top-[24px] left-[27px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
          >
            Varianty příspěvku
          </h2>
          <nav
            aria-label="Varianty"
            className="absolute top-[71px] left-[27px] flex h-[61px] w-[727px] items-center gap-[5px] rounded-[14px] bg-well px-[5px]"
          >
            {draft.variants.map((item) => {
              const active = item.network === variant.network;
              const content = (
                <>
                  <NetworkBadge network={item.network} />
                  <span
                    className={clsx(
                      "text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap",
                      active ? "text-primary" : "text-text",
                    )}
                  >
                    {NETWORK_LABEL[item.network]}
                  </span>
                  <span className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
                    {POST_FORMAT_LABEL[item.format]}
                  </span>
                  <span
                    className={clsx(
                      "absolute text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap",
                      active ? "top-[14px] left-[279px] text-primary" : "top-[15px] left-[280px] text-muted",
                    )}
                  >
                    {variantTime(item, state)}
                  </span>
                </>
              );
              const classes = "relative flex h-[51px] w-[356px] shrink-0 items-center gap-[12px] rounded-[11px] px-[14px]";
              return active ? (
                <div key={item.network} aria-current="page" className={clsx(classes, "border border-line bg-segment-active")}>
                  {content}
                </div>
              ) : (
                <Link
                  key={item.network}
                  href={variantHref(item.network, "", state)}
                  className={clsx(
                    classes,
                    "transition-colors duration-200 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  )}
                >
                  {content}
                </Link>
              );
            })}
          </nav>

          <h3 className="absolute top-[164px] left-[27px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
            Text pro {NETWORK_LABEL[variant.network]}
          </h3>
          {variant.textOptions ? (
            <>
              <Link
                href={variantHref(variant.network, "text", state)}
                className="absolute top-[153px] left-[593px] flex h-[36px] w-[161px] items-center justify-center gap-[8px] rounded-[9px] bg-hint text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-primary transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <PencilIcon size={18} strokeWidth={1.10833} />
                Upravit text
              </Link>
              <Link
                href={variantHref(variant.network, "text", state)}
                aria-label="Upravit text příspěvku"
                className="absolute top-[202px] left-[27px] block h-[133px] w-[727px] rounded-[13px] border border-line bg-field transition-colors duration-200 hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="absolute top-[16px] left-[18px] w-[680px] text-[17px] leading-[27px] font-medium tracking-[-0.014em] text-ink">
                  {caption}
                </span>
              </Link>
            </>
          ) : (
            <div className="absolute top-[202px] left-[27px] h-[133px] w-[727px] rounded-[13px] border border-line bg-field">
              <p className="absolute top-[16px] left-[18px] w-[680px] text-[17px] leading-[27px] font-medium tracking-[-0.014em] text-ink">
                {caption}
              </p>
            </div>
          )}

          <div className="absolute top-[352px] left-[27px] flex h-[84px] w-[727px] items-center gap-[16px] rounded-[13px] bg-well px-[12px]">
            <PostMediaView media={draft.media} stars="thumb" sizes="80px" className="h-[60px] w-[80px] shrink-0 rounded-[8px]" />
            <div className="flex w-[418px] shrink-0 flex-col gap-[4px]">
              <p className="text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">{variant.file.name}</p>
              <p className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">{fileDetail(variant)}</p>
            </div>
            <p className="flex h-[28px] items-center gap-[6px] rounded-[9px] bg-mint px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-green">
              <SmallTickIcon strokeWidth={1.07917} />
              Formát v pořádku
            </p>
          </div>

          <span aria-hidden="true" className="absolute top-[459px] left-[27px] h-px w-[727px] bg-line" />
          <h3 className="absolute top-[483px] left-[27px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            Termíny vydání
          </h3>
          <Link
            href={withState(TERMS, state)}
            className="absolute top-[477px] left-[194px] flex h-[39px] w-[201px] items-center justify-center rounded-[10px] bg-hint text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre text-primary transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {"Doporučené časy  →"}
          </Link>
          <p className="absolute top-[488px] left-[641px] text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-pre text-muted">
            {"Praha  ·  SEČ"}
          </p>
          <ul aria-label="Termíny vydání">
            {byTime(draft.variants, state).map((item, i) => (
              <li key={item.network} className="absolute left-[27px]" style={{ top: 535 + i * 79 }}>
                <Link
                  href={timeHref(item.network, state)}
                  aria-label={`Změnit čas: ${NETWORK_LABEL[item.network]}, ${variantTime(item, state)}`}
                  className="group flex h-[68px] w-[727px] items-center gap-[12px] rounded-[13px] bg-well px-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                <NetworkBadge network={item.network} size={26} />
                <span className="flex w-[397px] shrink-0 flex-col gap-[2px]">
                  <span className="text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                    {NETWORK_LABEL[item.network]}
                  </span>
                  <span className="text-[13px] leading-[18px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
                    {`${POST_FORMAT_LABEL[item.format]}  ·  ${item.ratio}`}
                  </span>
                </span>
                <span className="text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-nowrap text-text">
                  {weekdayShortDate(date)}
                </span>
                <span className="text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                  {variantTime(item, state)}
                </span>
                <span className="absolute top-[16px] left-[601px] flex h-[36px] w-[109px] items-center justify-center gap-[7px] rounded-[9px] border border-line bg-paper text-[13px] leading-[18px] font-bold tracking-[-0.004em] whitespace-nowrap text-primary transition-colors duration-200 group-hover:bg-hint">
                  <ClockIcon size={16} strokeWidth={1.07917} />
                  Změnit čas
                </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="nahled" className="relative h-[710px] w-[541px] shrink-0">
          <h2
            id="nahled"
            className="absolute top-[26px] left-[28px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
          >
            Náhled na síti
          </h2>
          <Link
            href={fullHref}
            className="absolute top-[17px] left-[183px] flex h-[36px] w-[158px] items-center justify-center gap-[8px] rounded-[9px] border border-line bg-paper text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-primary transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowUpRightIcon size={18} strokeWidth={1.50417} />
            Celý formát
          </Link>
          <p className="absolute top-[21px] left-[365px] flex h-[28px] items-center rounded-[9px] border border-line bg-paper px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-pre text-text">
            {variantLabel(variant)}
          </p>
          <div className="absolute top-[78px] left-[55px]">
            {variant.network === "linkedin" ? (
              <LinkedInPreview profile={profile} text={caption} media={draft.media} mediaHref={fullHref} />
            ) : (
              <InstagramPreview
                width={431}
                mediaHeight={391}
                profile={profile}
                text={caption}
                media={draft.media}
                duration={variant.duration}
                mediaHref={fullHref}
              />
            )}
          </div>
        </section>
      </div>
    </>
  );
}
