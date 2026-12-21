"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { applyAdvisedTimeAction } from "@/app/(app)/prispevky/actions";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import type { LiveAdvice } from "@/lib/advice";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { StatusChip } from "../parts";
import { variantsCount } from "../routes";
import { adviceFacts } from "../schedule";
import { AdviceChart, AdviceChartLabels } from "./AdviceChart";
import { LIVE, liveSteps, type TermsDraft } from "./shared";
import { buttonClass, Card, FlowPage, FormError, LiveHeader, LiveStepper } from "./ui";

/**
 * "O03 / Proč zveřejnit Reel v 19:00", "O04 / Proč zveřejnit fotku v 9:00" on real data: the
 * profile's median rate by hour, how much the recommended hour beats the chosen one, how to read it.
 */
export function LiveTimeAdvice({
  post,
  variantId,
  draft,
  advice,
  author,
  approver,
}: {
  post: EditorPost;
  variantId: string;
  /** The day and times picked in "Kdy příspěvek vydat?", saved only when the advice is applied. */
  draft: TermsDraft;
  advice: LiveAdvice;
  author: string;
  approver: string;
}) {
  const variant = post.variants.find((v) => v.id === variantId)!;
  const format = POST_FORMAT_LABEL[variant.format as PostFormat] ?? variant.format;
  const { date } = draft;
  const facts = adviceFacts(advice, draft.times[variantId] || variant.time || "09:00");
  const back = LIVE.terms(post.id, draft);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const sections = [
    { title: "Co porovnáváme", text: advice.compared },
    { title: "Jak počítáme výsledek", text: advice.method },
    { title: `Proč navrhujeme ${advice.time}`, text: facts.why },
  ];

  function apply() {
    setError(undefined);
    startTransition(async () => {
      const result = await applyAdvisedTimeAction({ postId: post.id, date, times: { ...draft.times, [variantId]: advice.time } });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <FlowPage>
      <LiveHeader
        backHref={back}
        backLabel="Zpět k časům"
        title={`Proč právě ${advice.time}?`}
        subtitle={`${NETWORK_LABEL[variant.network]}  /  ${format}  /  ${variant.account.name}  /  ${longDate(fromKey(date))}`}
        actions={
          <>
            <Link href={back} className={buttonClass("secondary")}>
              Zpět k časům
            </Link>
            <button type="button" onClick={apply} disabled={pending} className={buttonClass("primary")}>
              {pending ? "Ukládám…" : `Použít ${advice.time}`}
            </button>
          </>
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date, approver, firstVariant: { network: variant.network, id: variant.id } })}
        active={2}
        fullHref={LIVE.timeline(post.id)}
      />
      <div className="mt-2">
        <FormError>{error}</FormError>
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <Card label="Výkon podle hodin" className="min-w-0 flex-[1.6]">
          <div className="flex items-center gap-3">
            <NetworkBadge network={variant.network} size={30} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[16px] leading-[22px] font-bold tracking-[-0.02em] text-ink">{`${NETWORK_LABEL[variant.network]}  /  ${format}`}</span>
              <span className="truncate text-[12px] leading-[17px] font-medium text-muted">{variant.account.name}</span>
            </span>
            <StatusChip tone="active">{advice.period}</StatusChip>
          </div>
          <span aria-hidden="true" className="my-4 block h-px bg-line" />
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">{`Míra ${advice.metric} po 72 hodinách`}</h2>
          <p className="mt-1 text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-muted">Medián pro každý časový interval. Pod sloupcem je počet příspěvků.</p>
          <div className="mt-5">
            <AdviceChart hours={advice.hours} best={advice.time} scale={advice.scale.full} size="full" />
            <AdviceChartLabels hours={advice.hours} best={advice.time} size="full" />
          </div>
          {facts.lift && facts.baselineHour !== advice.time && (
            <div className="mt-5 rounded-[13px] bg-hint px-4 py-3">
              <p className="text-[26px] leading-[34px] font-bold tracking-[-0.038em] text-primary">{facts.lift}</p>
              <p className="mt-1 text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-text">
                {`Rozdíl mezi hodinou od ${advice.time} a tvým časem v hodině od ${facts.baselineHour}.`}
              </p>
            </div>
          )}
        </Card>

        <Card label="Jak číst doporučení" className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">Jak číst doporučení</h2>
          {sections.map((section) => (
            <div key={section.title} className="mt-5">
              <h3 className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">{section.title}</h3>
              <p className="mt-1.5 text-[14px] leading-[21px] font-medium tracking-[-0.01em] text-text">{section.text}</p>
            </div>
          ))}
          {facts.sample && (advice.hours.find((h) => h.hour === advice.time)?.count ?? 0) < 5 && (
            <div className="mt-auto pt-5">
              <div className="rounded-[13px] bg-sand px-4 py-3 tracking-[-0.01em]">
                <p className="text-[15px] leading-[21px] font-bold text-amber">Malý vzorek</p>
                <p className="mt-1.5 text-[13px] leading-[19px] font-medium text-text">{facts.sample}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </FlowPage>
  );
}
