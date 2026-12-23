"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveTimesAction } from "@/app/(app)/prispevky/actions";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { ADVICE_AFTER_HOURS, ADVICE_DAYS, MIN_POSTS } from "@/lib/advice";
import type { PostAdvice } from "@/lib/data/advice";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { StatusChip } from "../parts";
import { variantsCount } from "../routes";
import { AdviceChart, AdviceChartLabels } from "./AdviceChart";
import { LIVE, liveSteps, type TermsDraft } from "./shared";
import { buttonClass, Card, Eyebrow, FlowPage, FOCUS, FormError, INPUT, LiveHeader, LiveStepper, ROW } from "./ui";

/**
 * "O01 / Kdy příspěvek vydat?" on real data: the day and each network's time on one card.
 * Each network with enough published posts gets its recommended time with the median rate by
 * hour behind it, as in the prototype's O01 cards.
 */
export function LiveTerms({
  post,
  author,
  approver,
  today,
  timeZoneLabel,
  advice,
  suggest,
  draft,
}: {
  post: EditorPost;
  author: string;
  approver: string;
  today: string;
  timeZoneLabel: string;
  /** Recommended times of each variant by weekday (O01); empty when there is no data or it is off. */
  advice: PostAdvice;
  /** "Navrhovat čas vydání" in the publishing settings. */
  suggest: boolean;
  /** Unsaved day and times coming back from "Proč právě…". */
  draft?: TermsDraft | null;
}) {
  const [date, setDate] = useState(draft && draft.date >= today ? draft.date : post.date && post.date >= today ? post.date : today);
  const [times, setTimes] = useState<Record<string, string>>(
    Object.fromEntries(post.variants.map((v) => [v.id, draft?.times[v.id] || v.time || "09:00"])),
  );
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const first = post.variants[0];
  const sameTime = new Set(Object.values(times)).size === 1;
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const adviceOf = (variantId: string) => advice[variantId]?.[weekday] ?? null;
  const advised = post.variants.filter((v) => adviceOf(v.id));
  const anyAdvice = advised.length > 0;

  function save(chosen = times) {
    setError(undefined);
    if (date < today) return setError("Den vydání už proběhl. Vyber dnešek nebo pozdější den.");
    setTimes(chosen);
    startTransition(async () => {
      const result = await saveTimesAction({ postId: post.id, date, times: chosen });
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
          anyAdvice ? (
            <>
              <button type="button" onClick={() => save()} disabled={pending} className={buttonClass("secondary")}>
                Ponechat moje časy
              </button>
              <button
                type="button"
                onClick={() => save({ ...times, ...Object.fromEntries(advised.map((v) => [v.id, adviceOf(v.id)!.time])) })}
                disabled={pending}
                className={buttonClass("primary")}
              >
                {pending ? "Ukládám…" : advised.length === 1 ? "Použít návrh" : advised.length === 2 ? "Použít oba návrhy" : "Použít všechny návrhy"}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => save()} disabled={pending || !post.variants.length} className={buttonClass("primary")}>
              {pending ? "Ukládám…" : "Pokračovat ke schválení"}
            </button>
          )
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={2}
        fullHref={LIVE.timeline(post.id)}
      />

      <Card label="Termín vydání" className={clsx("mt-4", !anyAdvice && "max-w-[880px]")}>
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
          <ul className={clsx("mt-2 grid gap-3", anyAdvice && post.variants.length > 1 && "xl:grid-cols-2")}>
            {post.variants.map((v) => {
              const a = adviceOf(v.id);
              return (
                <li key={v.id} className={clsx(a ? "rounded-[14px] border border-line bg-paper p-4" : ROW)}>
                  <div className="flex items-center gap-3">
                    <NetworkBadge network={v.network} size={a ? 30 : 24} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={clsx("truncate font-bold text-ink", a ? "text-[16px] leading-[22px] tracking-[-0.02em]" : "text-[14px] leading-[19px]")}>
                        {a ? `${NETWORK_LABEL[v.network]}  /  ${POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}` : v.account.name}
                      </span>
                      <span className="truncate text-[12px] leading-[17px] font-medium text-muted">
                        {a ? v.account.name : `${NETWORK_LABEL[v.network]}  ·  ${POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}`}
                      </span>
                    </span>
                    {a ? (
                      <StatusChip tone="idle">{a.period}</StatusChip>
                    ) : (
                      <TimeInput label={v.account.name} value={times[v.id]} onChange={(t) => setTimes({ ...times, [v.id]: t })} />
                    )}
                  </div>
                  {a && (
                    <>
                      <span aria-hidden="true" className="my-4 block h-px bg-line" />
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <p className="text-[11px] leading-[15px] font-bold tracking-[0.05em] text-primary">DOPORUČENÝ ČAS</p>
                          <p className="mt-1 text-[40px] leading-[46px] font-bold tracking-[-0.038em] text-primary">{a.time}</p>
                        </div>
                        <label className="flex flex-col gap-1 text-[13px] leading-[18px] font-semibold text-muted">
                          Vybraný čas
                          <TimeInput label={v.account.name} value={times[v.id]} onChange={(t) => setTimes({ ...times, [v.id]: t })} />
                        </label>
                      </div>
                      <p className="mt-3 text-[14px] leading-[21px] font-medium tracking-[-0.01em] text-text">{a.reason}</p>
                      <div className="mt-3 rounded-[12px] bg-well px-4 pt-3 pb-3">
                        <h3 className="mb-2 text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-ink">{`Míra ${a.metric} podle hodiny vydání`}</h3>
                        <AdviceChart hours={a.hours} best={a.time} scale={a.scale.compact} size="compact" />
                        <AdviceChartLabels hours={a.hours} best={a.time} size="compact" />
                      </div>
                      <div className="mt-4 flex flex-wrap justify-between gap-2">
                        <Link href={LIVE.why(post.id, v.network, v.id, { date, times })} className={buttonClass("secondary", "min-w-[170px]")}>
                          Proč tento čas?
                        </Link>
                        <button
                          type="button"
                          onClick={() => setTimes({ ...times, [v.id]: a.time })}
                          disabled={times[v.id] === a.time}
                          className={clsx(
                            "inline-flex h-10 min-w-[170px] items-center justify-center rounded-[10px] bg-hint px-4 text-[14px] leading-[19px] font-bold text-primary transition-[filter] duration-200 hover:brightness-[0.97] disabled:opacity-60",
                            FOCUS,
                          )}
                        >
                          {times[v.id] === a.time ? `Použito ${a.time}` : `Použít ${a.time}`}
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] font-medium text-muted">Příspěvek zatím nemá žádnou síť. Vyber profily v zadání.</p>
        )}
        {post.variants.some((v) => !adviceOf(v.id)) && (
          <p className="mt-4 text-[12px] leading-[18px] font-medium text-muted">
            {suggest
              ? `Doporučený čas se objeví, až bude mít profil aspoň ${MIN_POSTS} vydaných příspěvků s výsledky po ${ADVICE_AFTER_HOURS} hodinách.`
              : "Doporučené časy jsou vypnuté v Nastavení → Publikování."}
          </p>
        )}
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      </Card>

      {anyAdvice && (
        <Card label="Jak doporučení vzniklo" className="mt-3">
          <h2 className="text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">Jak doporučení vzniklo</h2>
          <p className="mt-1 text-[13px] leading-[19px] font-medium text-muted">
            {`Stejný profil a formát, nejlépe stejný den v týdnu, za posledních ${ADVICE_DAYS} dní. Výsledky porovnáváme ${ADVICE_AFTER_HOURS} hodin po vydání.`}
          </p>
        </Card>
      )}
    </FlowPage>
  );
}

function TimeInput({ label, value, onChange }: { label: string; value: string; onChange: (time: string) => void }) {
  return (
    <input
      type="time"
      aria-label={`Čas vydání: ${label}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={clsx(INPUT, "w-[124px]")}
    />
  );
}
