import clsx from "clsx";
import Link from "next/link";
import { PencilIcon, TickCircleIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { PrimaryButton } from "@/components/ui/Button";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostDraft, type PostVariant } from "@/lib/domain";
import { EditorHeader } from "./EditorHeader";
import { PostStepper } from "./PostStepper";
import { draftSteps, type DraftState, TERMS, TIMELINE, variantHref, variantText, variantTime, withState } from "./routes";

/** The preview is 672 px tall; its width follows the variant's aspect ratio ("9∶16" → 378 px). */
const PREVIEW_HEIGHT = 672;

function aspect(ratio: string) {
  const [w, h] = ratio.split("∶").map(Number);
  return w && h ? w / h : 1;
}

/** "Titulní snímek Reelu" for videos, "Fotografie  /  4∶5" for pictures. */
function formatSubtitle(variant: PostVariant) {
  const still = variant.format === "photo" || variant.format === "carousel";
  return still ? `Fotografie    /    ${variant.ratio}` : `Titulní snímek ${variant.format === "reel" ? "Reelu" : "videa"}`;
}

/**
 * "48 / Reel přes celou výšku" and "49 / Fotka přes celou výšku" (Figma 10:1143, 10:1144):
 * the variant at its real proportions, 672 px tall, next to a 577 px summary card.
 */
export function FullFormat({ draft, variant, state }: { draft: PostDraft; variant: PostVariant; state: DraftState }) {
  const date = fromKey(draft.date);
  const caption = variantText(variant, state.text);
  const width = Math.round(PREVIEW_HEIGHT * aspect(variant.ratio) * 10) / 10;
  const profile = draft.profile[variant.network] ?? { name: draft.brand, detail: "" };
  const editorHref = variantHref(variant.network, "", state);
  const specs = [variant.file.size, variant.file.type, variant.duration].filter(Boolean).join("  /  ");

  return (
    <>
      <EditorHeader
        backHref={editorHref}
        backLabel="Zpět do editoru"
        title={draft.title}
        subtitle={`${NETWORK_LABEL[variant.network]}    /    ${formatSubtitle(variant)}`}
        actionsTop={8}
        actions={
          <PrimaryButton
            href={editorHref}
            icon={<PencilIcon size={18} strokeWidth={1.3125} />}
            className="w-[211px]"
            style={{ height: 45 }}
          >
            Zpět do editoru
          </PrimaryButton>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={draftSteps(draft, { content: POST_FORMAT_LABEL[variant.format], active: 1, state })}
        active={1}
        fullHref={withState(TIMELINE, state)}
      />

      <div className="mt-[20px] flex gap-[20px]">
        <div className="flex h-[718px] w-[747px] shrink-0 justify-center pt-[23px]">
          <PostMediaView
            media={draft.media}
            sizes={`${width}px`}
            priority
            className="shrink-0 rounded-[12px]"
            style={{ width, height: PREVIEW_HEIGHT }}
          >
            {variant.network === "instagram" && (
              <>
                <span className="absolute top-[21px] left-[19px] flex h-[40px] items-center gap-[8px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-white">
                  <NetworkBadge network="instagram" />
                  {profile.name}
                </span>
                <span aria-hidden="true" className="absolute inset-x-0 top-[505px] h-[167px] bg-espresso opacity-64" />
                <p className="absolute top-[538px] left-[20px] w-[335px] text-[16px] leading-[23px] font-semibold tracking-[-0.014em] text-white">
                  {caption}
                </p>
              </>
            )}
          </PostMediaView>
        </div>

        <section
          aria-labelledby="varianta"
          className="relative h-[718px] w-[577px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
        >
          <nav
            aria-label="Varianty"
            className="absolute top-[26px] left-[24px] flex h-[51px] w-[526px] items-center gap-[6px] rounded-[13px] bg-well px-[5px]"
          >
            {draft.variants.map((item) => {
              const active = item.network === variant.network;
              const classes = clsx(
                "flex h-[41px] w-[255px] shrink-0 items-center justify-center gap-[8px] rounded-[9px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-pre",
                active ? "bg-segment-active text-ink shadow-[0_1px_2px_#0f1a3d14]" : "text-text",
              );
              const content = (
                <>
                  <NetworkBadge network={item.network} size={20} />
                  {`${POST_FORMAT_LABEL[item.format]}  ${item.ratio}`}
                </>
              );
              return active ? (
                <div key={item.network} aria-current="page" className={classes}>
                  {content}
                </div>
              ) : (
                <Link
                  key={item.network}
                  href={variantHref(item.network, "nahled", state)}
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
          <h2
            id="varianta"
            className="absolute top-[125px] left-[25px] text-[25px] leading-[34px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
          >
            {NETWORK_LABEL[variant.network]}
          </h2>
          <p className="absolute top-[173px] left-[25px] text-[16px] leading-[22px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
            {specs}
          </p>
          <h3 className="absolute top-[244px] left-[25px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
            Text příspěvku
          </h3>
          <p className="absolute top-[289px] left-[25px] w-[521px] text-[18px] leading-[28px] font-medium tracking-[-0.014em] text-text">
            {caption}
          </p>
          <span aria-hidden="true" className="absolute top-[462px] left-[25px] h-px w-[525px] bg-line" />
          <p className="absolute top-[496px] left-[25px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
            {longDate(date)}
          </p>
          <p className="absolute top-[491px] left-[472px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-primary">
            {variantTime(variant, state)}
          </p>
          <p className="absolute top-[530px] left-[25px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">
            Automatické vydání po schválení
          </p>
          <PrimaryButton
            href={withState(TERMS, state)}
            icon={<TickCircleIcon strokeWidth={1.6875} />}
            className="absolute top-[627px] left-[25px] w-[525px]"
            style={{ height: 54 }}
          >
            Vybrat termíny
          </PrimaryButton>
        </section>
      </div>
    </>
  );
}
