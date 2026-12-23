"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, useTransition } from "react";
import { chooseTextAction, suggestTextsAction } from "@/app/(app)/prispevky/actions";
import { CheckIcon } from "@/components/icons";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat, type TextOption } from "@/lib/domain";
import { NETWORK_LOCATIVE } from "../routes";
import { FeedPreview } from "./LiveVariant";
import { LIVE, liveSteps } from "./shared";
import { buttonClass, Card, FlowPage, FOCUS, FormError, LiveHeader, LiveStepper } from "./ui";

/**
 * "18 / Úprava varianty" on real data: the caption in use on a plain card with an outlined button,
 * versions written by AI from the brief, the photo and the brand's style on tinted cards with a
 * primary button. The preview shows the version under the pointer.
 */
export function LiveTextChoice({
  post,
  variantId,
  author,
  approver,
  aiTexts,
}: {
  post: EditorPost;
  variantId: string;
  author: string;
  approver: string;
  aiTexts: boolean;
}) {
  const variant = post.variants.find((v) => v.id === variantId) ?? post.variants[0];
  const [options, setOptions] = useState<TextOption[]>(variant.textOptions.filter((o) => o.text.trim() !== variant.caption.trim()));
  const [shown, setShown] = useState<string>();
  const [error, setError] = useState<string>();
  const [writing, startWriting] = useTransition();
  const [choosing, startChoosing] = useTransition();
  const asked = useRef(false);

  const others = post.variants.filter((v) => v.id !== variant.id);
  const format = POST_FORMAT_LABEL[variant.format as PostFormat] ?? variant.format;
  const back = LIVE.variant(post.id, variant.network, variant.id);

  function suggest() {
    setError(undefined);
    startWriting(async () => {
      const result = await suggestTextsAction({ postId: post.id, variantId: variant.id });
      if ("error" in result) setError(result.error);
      else setOptions(result.options);
    });
  }

  function choose(option: TextOption | null) {
    setError(undefined);
    startChoosing(async () => {
      const result = await chooseTextAction({ postId: post.id, variantId: variant.id, optionId: option?.id ?? null, text: option?.text ?? variant.caption });
      if (result?.error) setError(result.error);
    });
  }

  // The first visit writes the versions right away.
  useEffect(() => {
    if (aiTexts && !options.length && !asked.current) {
      asked.current = true;
      suggest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on the first visit
  }, []);

  const cards: { option: TextOption | null; title: string; text: string; action: string }[] = [
    ...(variant.caption.trim() ? [{ option: null, title: "Současný text", text: variant.caption, action: "Ponechat současný text" }] : []),
    ...options.map((o) => ({ option: o, title: o.title, text: o.text, action: o.action })),
  ];
  const previewText = cards.find((c) => (c.option?.id ?? "current") === shown)?.text ?? variant.caption;

  return (
    <FlowPage>
      <LiveHeader backHref={back} backLabel="Zpět do editoru" title="Upravit text" subtitle={`${NETWORK_LABEL[variant.network]}  /  ${post.title}`} />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: "Úprava textu", date: post.date, approver, firstVariant: { network: variant.network, id: variant.id } })}
        active={1}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
        <Card labelledBy="volba-textu" className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="volba-textu" className="text-[18px] leading-[25px] font-bold tracking-[-0.025em] text-ink">
                Vyber verzi pro {format}
              </h2>
              {others.length > 0 && (
                <p className="mt-1 text-[14px] leading-[20px] font-medium text-muted">
                  Na {[...new Set(others.map((o) => NETWORK_LOCATIVE[o.network]))].join(" a ")} zůstane původní text.
                </p>
              )}
            </div>
            {aiTexts && (
              <button type="button" onClick={suggest} disabled={writing || choosing} className={buttonClass("secondary")}>
                {writing ? "Píšu verze…" : options.length ? "Navrhnout jiné verze" : "Navrhnout verze"}
              </button>
            )}
          </div>

          <ul className="mt-5 flex flex-col gap-4" aria-busy={writing}>
            {cards.map((card) => {
              const inUse = card.option === null;
              const key = card.option?.id ?? "current";
              return (
                <li
                  key={key}
                  onMouseEnter={() => setShown(key)}
                  onMouseLeave={() => setShown(undefined)}
                  className={clsx("rounded-[14px] p-5", inUse ? "bg-well" : "bg-hint")}
                >
                  <h3 className="text-[16px] leading-[22px] font-bold tracking-[-0.014em] text-ink">{card.title}</h3>
                  <p className="mt-3 text-[15px] leading-[24px] font-medium tracking-[-0.014em] whitespace-pre-line text-text">{card.text}</p>
                  {card.option?.note && <p className="mt-2 text-[13px] leading-[18px] font-medium text-muted">{card.option.note}</p>}
                  <button
                    type="button"
                    onClick={() => choose(card.option)}
                    onFocus={() => setShown(key)}
                    disabled={choosing || writing}
                    className={clsx(
                      "mt-5 flex h-10 min-w-[200px] items-center justify-center gap-2 rounded-[11px] px-4 text-[14px] leading-[19px] tracking-[-0.014em] whitespace-nowrap disabled:opacity-60",
                      inUse
                        ? "border border-line bg-paper font-semibold text-ink transition-colors duration-200 hover:bg-hint"
                        : "bg-primary font-bold text-on-primary shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06]",
                      FOCUS,
                    )}
                  >
                    <CheckIcon size={16} strokeWidth={inUse ? 1.425 : 1.6875} />
                    {card.action}
                  </button>
                </li>
              );
            })}
            {writing &&
              Array.from({ length: options.length ? 0 : 3 }, (_, i) => (
                <li key={`writing-${i}`} aria-hidden="true" className="h-[168px] animate-pulse rounded-[14px] bg-hint" />
              ))}
          </ul>
          {writing && <p className="mt-3 text-[13px] leading-[18px] font-medium text-muted">Píšu tři verze podle zadání, fotky a profilu značky. Trvá to obvykle do půl minuty.</p>}
          {!aiTexts && !options.length && (
            <p className="mt-3 text-[13px] leading-[18px] font-medium text-muted">Návrhy textů zatím nejsou zapnuté. Text upravíš v editoru.</p>
          )}
          <div className="mt-3">
            <FormError>{error}</FormError>
          </div>
        </Card>

        <section aria-label="Náhled na síti" className="w-full shrink-0 lg:w-[340px]">
          <FeedPreview
            post={post}
            network={variant.network}
            name={(variant.account.handle ?? variant.account.name).replace(/^@/, "")}
            detail={variant.account.name}
            text={previewText}
            format={variant.format as PostFormat}
          />
        </section>
      </div>
    </FlowPage>
  );
}
