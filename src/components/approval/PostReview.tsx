import clsx from "clsx";
import type { ReactNode } from "react";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { PostStepper, type Step } from "@/components/editor/PostStepper";
import { ArrowLeftIcon, CalendarIcon, ChatIcon, CheckIcon, SendIcon } from "@/components/icons";
import { PostMediaView } from "@/components/post/PostMediaView";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { StateBadge } from "@/components/ui/StateBadge";
import { fromKey, weekdayShortDate } from "@/lib/calendar";
import { POST_FORMAT_LABEL, type PostState, type ReviewComment, type ReviewPost } from "@/lib/domain";
import { dayAndTime, inWeekday, onWeekday, past } from "./format";
import { ActionButton, Avatar, Field } from "./parts";
import { QUEUE, reviewHref } from "./routes";

/**
 * Where a single post's decision stands: the review (14), returning it with a comment (15),
 * returned (16), approved (17), and for a manual post the confirmation (26, 27).
 */
export type ReviewStage = "review" | "return" | "returned" | "approved" | "confirm" | "confirmed";

type Button = { label: string; href?: string; icon: ReactNode; width: number };

/** The right edge of the primary button in the panel; the secondary one starts at 29 px. */
const BUTTONS_RIGHT = 727;

/**
 * "14 / Kontrola příspěvku" … "17 / Schváleno", "26 / Potvrzení publikace", "27 / Vydání
 * potvrzeno" (Figma 4:15–4:18, 4:27, 4:28): the post in its full format on the left and the
 * decision on the right.
 */
export function PostReview({ post, stage }: { post: ReviewPost; stage: ReviewStage }) {
  const { owner, approver } = post;
  const review = reviewHref(post.id);
  const noun = post.format === "story" ? "příběhu" : "příspěvku";
  const back = { href: "/plan", icon: <CalendarIcon />, label: "Otevřít plán", width: 242 };
  const toQueue = { label: "Zpět na schvalování", href: QUEUE, icon: <ArrowLeftIcon size={18} />, width: 250 };

  const config: Record<
    ReviewStage,
    { title: string; state: PostState; active: number; detail: string; comment: "note" | "return"; info: string; buttons: [Button, Button] }
  > = {
    review: {
      title: "Kontrola příspěvku",
      state: "pending_approval",
      active: 3,
      detail: "Kontrola",
      comment: "note",
      info: `Schválením naplánuješ tento ${post.format === "reel" ? "Reel" : "příspěvek"} ${onWeekday(post.date)} v ${post.time}. Další potvrzení nebude potřeba.`,
      buttons: [
        { label: "Vrátit s komentářem", href: reviewHref(post.id, "vratit"), icon: <ChatIcon size={18} strokeWidth={1.1083} />, width: 262 },
        { label: "Schválit a naplánovat", href: reviewHref(post.id, "schvaleno"), icon: <CheckIcon />, width: 301 },
      ],
    },
    return: {
      title: "Vrátit s komentářem",
      state: "pending_approval",
      active: 3,
      detail: "Komentář",
      comment: "return",
      info: `Po vrácení se vydání pozastaví. ${owner.firstName} dostane tento komentář spolu s úkolem.`,
      buttons: [
        { label: "Zpět na kontrolu", href: review, icon: <ArrowLeftIcon size={18} />, width: 230 },
        { label: "Odeslat komentář a vrátit", href: reviewHref(post.id, "vraceno"), icon: <SendIcon size={18} strokeWidth={1.6625} />, width: 318 },
      ],
    },
    returned: {
      title: "Předáno k úpravě",
      state: "changes_requested",
      active: 1,
      detail: "K úpravě",
      comment: "return",
      info: `Příspěvek se nevydá, dokud ${owner.firstName} neodevzdá novou verzi a tým ji znovu neschválí.`,
      buttons: [toQueue, back],
    },
    approved: {
      title: "Příspěvek je v plánu",
      state: "scheduled",
      active: 4,
      detail: "V plánu",
      comment: "note",
      info: `${approver.name} ${past(approver, "schválil")} tuto verzi. Vydá se automaticky ${inWeekday(post.date)} v ${post.time}.`,
      buttons: [toQueue, back],
    },
    confirm: {
      title: "Potvrdit ruční vydání",
      state: "awaiting_confirmation",
      active: 4,
      detail: "Potvrdit",
      comment: "note",
      info: `Potvrď až po kontrole ${noun} na profilu. Odeslání připomínky samo o sobě neprokazuje vydání.`,
      buttons: [
        { label: "Zatím nepotvrzovat", href: QUEUE, icon: <ArrowLeftIcon size={18} />, width: 247 },
        { label: "Potvrdit vydání", href: reviewHref(post.id, "potvrzeno"), icon: <CheckIcon />, width: 284 },
      ],
    },
    confirmed: {
      title: "Vydání potvrzeno",
      state: "published",
      active: 4,
      detail: "Vydáno",
      comment: "note",
      info: `${approver.name} ${past(approver, "potvrdil")} vydání ručně. Výkon zatím neznáme.`,
      buttons: [toQueue, back],
    },
  };
  const screen = config[stage];

  const steps: Step[] = [
    { label: "Zadání", detail: owner.name },
    { label: "Příspěvek", detail: post.format === "story" ? POST_FORMAT_LABEL.story : post.formatName },
    { label: "Termíny", detail: weekdayShortDate(fromKey(post.date)) },
    { label: "Schválení", detail: approver.name },
    { label: "Vydání", detail: post.manual ? "Ručně" : "Automaticky" },
    { label: "Výsledky", detail: "Po vydání" },
  ];
  steps[screen.active] = { ...steps[screen.active], detail: screen.detail };

  const comment = screen.comment === "note" ? post.note : (post.returnComment ?? post.note);
  const [secondary, primary] = screen.buttons;

  return (
    <>
      <EditorHeader
        backHref={stage === "return" ? review : QUEUE}
        backLabel={stage === "return" ? "Zpět na kontrolu" : "Zpět na schvalování"}
        title={screen.title}
        subtitle={`${post.title}    /    ${post.formatName}`}
      />
      <PostStepper className="mt-[15px]" steps={steps} active={screen.active} queueHref={QUEUE} />

      <div className="mt-[20px] flex gap-5">
        <div className="relative h-[710px] w-[566px] shrink-0">
          <FormatPreview post={post} />
        </div>

        <section
          aria-labelledby="rozhodnuti"
          className="relative h-[710px] w-[758px] shrink-0 rounded-[20px] border border-line bg-paper shadow-[var(--shadow-card)]"
        >
          <div className="absolute top-[28px] left-[30px] flex">
            <StateBadge state={screen.state} />
          </div>
          <h2 id="rozhodnuti" className="absolute top-[78px] left-[29px] text-[27px] leading-[37px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            {post.title}
          </h2>
          <Field label="Termín vydání" value={dayAndTime(post.date, post.time)} className="absolute top-[148px] left-[30px] w-[285px]" />
          <Field
            label={post.manual ? "Zodpovídá" : owner.feminine ? "Autorka" : "Autor"}
            value={owner.name}
            className="absolute top-[148px] left-[385px] w-[323px]"
          />
          <span aria-hidden="true" className="absolute top-[223px] left-[29px] h-px w-[698px] bg-line" />

          <CommentBox comment={comment} returned={screen.comment === "return"} editable={stage === "return"} recipient={owner.firstNameDative} />

          <p className="absolute top-[485px] left-[31px] w-[668px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] text-text">{screen.info}</p>
          <span aria-hidden="true" className="absolute top-[593px] left-[29px] h-px w-[698px] bg-line" />

          <ActionButton
            href={secondary.href}
            tone="outline"
            icon={secondary.icon}
            className="absolute top-[623px] left-[29px] h-[49px]"
            style={{ width: secondary.width }}
          >
            {secondary.label}
          </ActionButton>
          <ActionButton
            href={primary.href}
            tone="primary"
            bold
            raised
            icon={primary.icon}
            className="absolute top-[623px] h-[49px]"
            style={{ left: BUTTONS_RIGHT - primary.width, width: primary.width }}
          >
            {primary.label}
          </ActionButton>
        </section>
      </div>
    </>
  );
}

/**
 * "Komentář": the owner's note on a grey ground, or the approver's comment on sand when the
 * post is returned. While returning, the comment is written here.
 */
function CommentBox({
  comment,
  returned,
  editable,
  recipient,
}: {
  comment: ReviewComment;
  returned: boolean;
  editable: boolean;
  recipient: string;
}) {
  const text = "absolute top-[69px] left-[69px] w-[596px] text-[17px] leading-[26px] font-medium tracking-[-0.014em] text-text";
  return (
    <div className={clsx("absolute top-[256px] left-[28px] h-[188px] w-[700px] rounded-[15px]", returned ? "bg-sand" : "bg-well")}>
      <Avatar member={comment.author} className="absolute top-[21px] left-[20px]" />
      <p className="absolute top-[23px] left-[69px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
        {comment.author.name}
      </p>
      {editable ? (
        <textarea
          aria-label={`Komentář pro ${recipient}`}
          defaultValue={comment.text}
          rows={4}
          className={clsx(text, "h-[104px] resize-none rounded-[6px] bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary")}
        />
      ) : (
        <p className={text}>{comment.text}</p>
      )}
    </div>
  );
}

/**
 * The post at full height as the network shows it: a Reel with its closing caption, or a
 * story with its title card. Colours inside the picture stay the same in both themes.
 */
function FormatPreview({ post }: { post: ReviewPost }) {
  return (
    <div className="absolute top-[34px] left-[102px] h-[642px] w-[362px] overflow-hidden rounded-[18px]">
      <PostMediaView media={post.media} sizes="362px" className="size-full">
        <div aria-hidden="true" className="absolute inset-0 bg-[#3b2927] opacity-19" />
        {post.story && <span aria-hidden="true" className="absolute top-[12px] left-[16px] h-[3px] w-[330px] rounded-[2px] bg-white" />}
        <div className="absolute top-[24px] left-[18px] flex h-9 items-center gap-[9px]">
          <NetworkBadge network={post.network} size={24} />
          <span className="text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-white">
            {post.profile}
          </span>
        </div>
        {post.story && (
          <div className="absolute top-[264px] left-[28px] h-[96px] w-[306px] rounded-[14px] bg-white whitespace-nowrap">
            <p className="absolute top-[15px] left-[22px] text-[24px] leading-[33px] font-extrabold tracking-[-0.025em] text-[#302523]">{post.story.title}</p>
            <p className="absolute top-[55px] left-[22px] text-[16px] leading-[22px] font-semibold tracking-[-0.014em] text-[#574944]">
              {post.story.question}
            </p>
          </div>
        )}
        {post.caption && (
          <>
            <div aria-hidden="true" className="absolute top-[465px] left-0 h-[177px] w-full bg-[#3b2927] opacity-65" />
            <p className="absolute top-[500px] left-[22px] w-[314px] text-[17px] leading-[24px] font-semibold tracking-[-0.014em] text-white">
              {post.caption}
            </p>
            <p className="absolute top-[596px] left-[22px] text-[13px] leading-[18px] font-semibold tracking-[-0.004em] whitespace-pre text-[#ffb975]">
              {`${post.duration ?? ""}    /    ${POST_FORMAT_LABEL[post.format]}`}
            </p>
          </>
        )}
      </PostMediaView>
    </div>
  );
}
