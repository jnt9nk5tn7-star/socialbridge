import clsx from "clsx";
import Link from "next/link";
import { ArrowUpRightIcon, FileIcon, ImageIcon, PencilIcon, PlayIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostDraft } from "@/lib/domain";
import { EditorHeader, SecondaryAction } from "./EditorHeader";
import { PostStepper } from "./PostStepper";
import { byTime, draftSteps, type DraftState, HISTORY, networksTitle, textsCount, TIMELINE, variantHref, variantsCount, variantTime, withState } from "./routes";

/** Chip tints of the variants in "Obsah balíčku": the first is terracotta, the second lilac. */
const CHIP_TONES = ["bg-hint text-primary", "bg-lilac text-purple"];

/**
 * "07 / Nový příspěvek" (Figma 4:8): the brief a post starts from, the networks it goes to
 * and a tip from past results. 831 px brief card, 492 px side column, 21 px apart.
 */
export function NewPostBrief({
  draft,
  inspiration,
  state,
}: {
  draft: PostDraft;
  inspiration: { title: string; text: string };
  state: DraftState;
}) {
  const date = fromKey(draft.date);

  return (
    <>
      <EditorHeader
        backHref="/plan"
        backLabel="Zpět do plánu"
        title="Nový příspěvek"
        subtitle={`${longDate(date)}    /    ${draft.brand}`}
        actions={
          <SecondaryAction href={withState(HISTORY, state)} className="w-[191px] rounded-[10px] font-bold tracking-[-0.01em] text-text">
            Historie úprav
          </SecondaryAction>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={draftSteps(draft, { content: variantsCount(draft.variants.length), active: 0, state })}
        active={0}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[22px] flex gap-[21px]">
        <article className="relative h-[706px] w-[831px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]">
          <h2 className="absolute top-[28px] left-[29px] text-[25px] leading-[34px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            {draft.title}
          </h2>
          <p className="absolute top-[72px] left-[29px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
            {`${draft.campaign}   ·   Námět od ${draft.authorGenitive}`}
          </p>
          <div className="absolute top-[121px] left-[29px]">
            <PostMediaView media={draft.media} sizes="771px" priority className="h-[334px] w-[771px] rounded-[14px]" />
          </div>
          <ul aria-label="Obsah balíčku" className="absolute top-[475px] left-[29px] flex h-[39px] items-center gap-[12px]">
            {draft.variants.map((variant, i) => {
              const still = variant.format === "photo" || variant.format === "carousel";
              return (
                <li
                  key={variant.network}
                  className={clsx(
                    "flex h-[28px] items-center gap-[6px] rounded-[9px] px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-pre",
                    CHIP_TONES[i % CHIP_TONES.length],
                  )}
                >
                  {still ? <ImageIcon size={14} strokeWidth={1.3875} /> : <PlayIcon />}
                  {`${POST_FORMAT_LABEL[variant.format]}   /   ${variant.duration ?? variant.ratio}`}
                </li>
              );
            })}
            <li className="flex h-[28px] items-center gap-[6px] rounded-[9px] bg-well px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-text">
              <FileIcon />
              {textsCount(draft.variants.length)}
            </li>
          </ul>
          <h3 className="absolute top-[547px] left-[29px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">
            Zadání
          </h3>
          <p className="absolute top-[588px] left-[29px] w-[750px] text-[18px] leading-[29px] font-medium tracking-[-0.014em] text-text">
            {draft.brief}
          </p>
        </article>

        <div className="flex w-[492px] shrink-0 flex-col gap-[20px]">
          <section
            aria-labelledby="site-namet"
            className="relative h-[443px] rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
          >
            <h2
              id="site-namet"
              className="absolute top-[23px] left-[24px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
            >
              {networksTitle(draft.variants.length)}
            </h2>
            <p className="absolute top-[63px] left-[24px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">
              Čas i text doladíš v editoru.
            </p>
            <ul>
              {byTime(draft.variants, state).map((variant, i) => (
                <li
                  key={variant.network}
                  className="absolute left-[24px] h-[76px] w-[442px] rounded-[12px] bg-well"
                  style={{ top: 111 + i * 90 }}
                >
                  <NetworkBadge network={variant.network} size={30} className="absolute top-[23px] left-[17px]" />
                  <span className="absolute top-[16px] left-[60px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                    {NETWORK_LABEL[variant.network]}
                  </span>
                  <span className="absolute top-[42px] left-[60px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
                    {`${POST_FORMAT_LABEL[variant.format]}   ·   ${variant.ratio}`}
                  </span>
                  <span className="absolute top-[25px] left-[359px] text-[18px] leading-[25px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
                    {variantTime(variant, state)}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href={variantHref(draft.variants[0].network, "", state)}
              className="absolute top-[310px] left-[24px] flex h-[49px] w-[442px] items-center justify-center gap-[8px] rounded-[12px] bg-primary text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-on-primary shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <PencilIcon size={18} strokeWidth={1.3125} />
              Otevřít v editoru
            </Link>
            <Link
              href="/knihovna"
              className="absolute top-[370px] left-[24px] flex h-[44px] w-[442px] items-center justify-center gap-[8px] rounded-[12px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-muted transition-colors duration-200 hover:bg-well focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ImageIcon />
              Procházet knihovnu
            </Link>
          </section>

          <aside
            aria-labelledby="inspirace"
            className="relative h-[243px] rounded-[18px] border border-line bg-paper"
          >
            <p className="absolute top-[23px] left-[24px] text-[12px] leading-[17px] font-bold tracking-[0.07em] whitespace-nowrap text-primary">
              INSPIRACE Z VÝSLEDKŮ
            </p>
            <h2
              id="inspirace"
              className="absolute top-[58px] left-[24px] text-[23px] leading-[32px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
            >
              {inspiration.title}
            </h2>
            <p className="absolute top-[102px] left-[24px] w-[410px] text-[16px] leading-[23px] font-medium tracking-[-0.014em] text-text">
              {inspiration.text}
            </p>
            <p className="absolute top-[175px] left-[24px] flex h-[40px] items-center gap-[8px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-primary">
              Prohlédnout výsledek
              <ArrowUpRightIcon size={17} />
            </p>
          </aside>
        </div>
      </div>
    </>
  );
}
