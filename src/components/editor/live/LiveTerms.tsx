"use client";

import clsx from "clsx";
import { useState, useTransition } from "react";
import { saveTimesAction } from "@/app/(app)/prispevky/actions";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { variantsCount } from "../routes";
import { LIVE, liveSteps } from "./shared";
import { buttonClass, Card, Eyebrow, FlowPage, FOCUS, FormError, INPUT, LiveHeader, LiveStepper, ROW } from "./ui";

/**
 * "O01 / Kdy příspěvek vydat?" on real data: the day and each network's time on one card.
 * Recommended times appear once the profiles have enough published posts to compare hours.
 */
export function LiveTerms({
  post,
  author,
  approver,
  today,
  timeZoneLabel,
}: {
  post: EditorPost;
  author: string;
  approver: string;
  today: string;
  timeZoneLabel: string;
}) {
  const [date, setDate] = useState(post.date && post.date >= today ? post.date : today);
  const [times, setTimes] = useState<Record<string, string>>(Object.fromEntries(post.variants.map((v) => [v.id, v.time || "09:00"])));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const first = post.variants[0];
  const sameTime = new Set(Object.values(times)).size === 1;

  function save() {
    setError(undefined);
    if (date < today) return setError("Den vydání už proběhl. Vyber dnešek nebo pozdější den.");
    startTransition(async () => {
      const result = await saveTimesAction({ postId: post.id, date, times });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <FlowPage>
      <LiveHeader
        backHref={first ? LIVE.variant(post.id, first.network, first.id) : LIVE.brief(post.id)}
        backLabel="Zpět na texty"
        title="Kdy příspěvek vydat?"
        subtitle={`${post.title}  ·  ${timeZoneLabel}`}
        actions={
          <button type="button" onClick={save} disabled={pending || !post.variants.length} className={buttonClass("primary")}>
            {pending ? "Ukládám…" : "Pokračovat ke schválení"}
          </button>
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={2}
        fullHref={LIVE.timeline(post.id)}
      />

      <Card label="Termín vydání" className="mt-4 max-w-[880px]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Den vydání</Eyebrow>
            <p className="mt-1 text-[20px] leading-[27px] font-bold tracking-[-0.025em] text-ink">{longDate(fromKey(date))}</p>
          </div>
          <label className="flex items-center gap-2 text-[13px] leading-[18px] font-semibold text-muted">
            Změnit den
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} className={clsx(INPUT, "bg-well")} />
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <Eyebrow>Čas podle sítí</Eyebrow>
          {post.variants.length > 1 && !sameTime && (
            <button
              type="button"
              onClick={() => setTimes(Object.fromEntries(post.variants.map((v) => [v.id, times[first.id]])))}
              className={clsx("rounded-[6px] text-[12px] font-bold text-primary hover:underline", FOCUS)}
            >
              Všude stejný čas
            </button>
          )}
        </div>
        {post.variants.length ? (
          <ul className="mt-2 flex flex-col gap-2">
            {post.variants.map((v) => (
              <li key={v.id} className={ROW}>
                <NetworkBadge network={v.network} size={24} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14px] leading-[19px] font-bold text-ink">{v.account.name}</span>
                  <span className="truncate text-[12px] leading-[17px] font-medium text-muted">
                    {`${NETWORK_LABEL[v.network]}  ·  ${POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}`}
                  </span>
                </span>
                <input
                  type="time"
                  aria-label={`Čas vydání: ${v.account.name}`}
                  value={times[v.id]}
                  onChange={(e) => setTimes({ ...times, [v.id]: e.target.value })}
                  className={clsx(INPUT, "w-[124px]")}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] font-medium text-muted">Příspěvek zatím nemá žádnou síť. Vyber profily v zadání.</p>
        )}
        <p className="mt-4 text-[12px] leading-[18px] font-medium text-muted">
          Doporučené časy podle výsledků se objeví, až budou mít profily dost vydaných příspěvků k porovnání.
        </p>
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      </Card>
    </FlowPage>
  );
}
