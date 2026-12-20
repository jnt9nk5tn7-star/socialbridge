"use client";

import clsx from "clsx";
import { useState, useTransition } from "react";
import { saveTimesAction } from "@/app/(app)/prispevky/actions";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { FlowHeader, Panel } from "../parts";
import { PostStepper } from "../PostStepper";
import { variantsCount } from "../routes";
import { LIVE, liveSteps } from "./shared";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * "O01 / Kdy příspěvek vydat?" on real data: the day and each network's time. Recommended times
 * appear once the profiles have enough published posts to compare hours.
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
  const [date, setDate] = useState(post.date || today);
  const [times, setTimes] = useState<Record<string, string>>(Object.fromEntries(post.variants.map((v) => [v.id, v.time || "09:00"])));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const first = post.variants[0];

  function save() {
    setError(undefined);
    if (date < today) return setError("Den vydání už proběhl. Vyber dnešek nebo pozdější den.");
    startTransition(async () => {
      const result = await saveTimesAction({ postId: post.id, date, times });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <>
      <FlowHeader
        backHref={first ? LIVE.variant(post.id, first.network, first.id) : LIVE.brief(post.id)}
        backLabel="Zpět do editoru"
        title="Kdy příspěvek vydat?"
        subtitle={`${post.title}    /    ${longDate(fromKey(date))}    /    ${timeZoneLabel}`}
      >
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className={clsx(
            "absolute top-[11px] right-0 flex h-[46px] w-[233px] items-center justify-center rounded-[10px] bg-primary text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-on-primary transition-[filter] duration-200 hover:brightness-[1.06] disabled:opacity-70",
            FOCUS,
          )}
        >
          {pending ? "Ukládám…" : "Pokračovat ke schválení"}
        </button>
      </FlowHeader>
      <PostStepper
        className="mt-[17px]"
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={2}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-[21px] flex gap-[20px]">
        <Panel label="Den vydání" className="w-[420px] px-[25px] py-[22px]">
          <p className="text-[12px] leading-[17px] font-bold tracking-[0.05em] text-primary">DEN VYDÁNÍ</p>
          <p className="mt-[10px] text-[28px] leading-[38px] font-bold tracking-[-0.038em] text-ink">{longDate(fromKey(date))}</p>
          <label className="mt-[18px] flex flex-col gap-[8px] text-[14px] leading-[19px] font-semibold text-muted">
            Změnit den
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => setDate(e.target.value)}
              className={clsx("h-[44px] rounded-[10px] border border-line bg-well px-3 text-[16px] font-bold text-ink", FOCUS)}
            />
          </label>
          <p className="mt-[18px] text-[14px] leading-[21px] font-medium text-muted">
            Doporučené časy podle výsledků se objeví, až budou mít profily dost vydaných příspěvků k porovnání.
          </p>
        </Panel>

        <Panel label="Časy vydání" className="flex-1 px-[25px] py-[22px]">
          <p className="text-[12px] leading-[17px] font-bold tracking-[0.05em] text-primary">ČASY PODLE SÍTÍ</p>
          <ul className="mt-[16px] flex flex-col gap-[12px]">
            {post.variants.map((v) => (
              <li key={v.id} className="flex h-[68px] items-center gap-[12px] rounded-[13px] bg-well px-[16px]">
                <NetworkBadge network={v.network} size={26} />
                <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  <span className="truncate text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-ink">{v.account.name}</span>
                  <span className="text-[13px] leading-[18px] font-medium text-muted">
                    {`${NETWORK_LABEL[v.network]}  ·  ${POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}`}
                  </span>
                </span>
                <input
                  type="time"
                  aria-label={`Čas vydání: ${v.account.name}`}
                  value={times[v.id]}
                  onChange={(e) => setTimes({ ...times, [v.id]: e.target.value })}
                  className={clsx("h-[40px] w-[112px] rounded-[9px] border border-line bg-paper px-2 text-[16px] font-bold text-ink", FOCUS)}
                />
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="mt-[14px] text-[14px] leading-[19px] font-semibold text-primary">
              {error}
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}
