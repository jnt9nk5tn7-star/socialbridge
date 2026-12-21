"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmManualAction, decideAction } from "@/app/(app)/schvalovani/actions";
import { LIVE, liveSteps, missing } from "@/components/editor/live/shared";
import { buttonClass, FlowPage, LiveHeader, LiveStepper } from "@/components/editor/live/ui";
import { variantsCount } from "@/components/editor/routes";
import { AlertIcon, CheckIcon, PencilIcon, SendIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate, weekdayShortDate } from "@/lib/calendar";
import type { ApprovalRound, EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const STATE_TEXT: Record<string, string> = {
  pending_approval: "Ke schválení",
  scheduled: "Naplánováno",
  published: "Vydáno",
  changes_requested: "Vráceno k úpravám",
  awaiting_confirmation: "Čeká na ruční vydání",
  draft: "Koncept",
};

type Decision = "approved" | "changes_requested";

/**
 * "11 / Kontrola", "14–17", "53–55" and "26, 27" on real data: every network of the post with its
 * text, and the decision network by network, or the confirmation of a network published by hand.
 */
export function LiveReview({
  post,
  author,
  approver,
  round,
  manual,
  canDecide,
  canEdit,
}: {
  post: EditorPost;
  author: string;
  approver: string;
  round: ApprovalRound | null;
  manual: { id: string; variantId: string }[];
  canDecide: boolean;
  /** Approvers and analysts review, they do not edit. */
  canEdit: boolean;
}) {
  const router = useRouter();
  const [decisions, setDecisions] = useState<Record<string, Decision>>(Object.fromEntries(post.variants.map((v) => [v.id, "approved" as Decision])));
  const [comments, setComments] = useState<Record<string, string>>({});
  const [links, setLinks] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const waiting = post.state === "pending_approval";
  const returning = Object.values(decisions).includes("changes_requested");
  const image = post.media.find((m) => m.kind === "image");

  function decide() {
    setError(undefined);
    startTransition(async () => {
      const result = await decideAction({
        postId: post.id,
        decisions: post.variants.map((v) => ({ variantId: v.id, decision: decisions[v.id], comment: comments[v.id] })),
      });
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  function confirm(publicationId: string) {
    setError(undefined);
    startTransition(async () => {
      const result = await confirmManualAction({ publicationId, permalink: links[publicationId] ?? "" });
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  const first = post.variants[0];
  return (
    <FlowPage>
      <LiveHeader
        backHref="/schvalovani"
        backLabel="Zpět na schvalování"
        title={waiting ? "Kontrola příspěvku" : manual.length ? "Potvrzení vydání" : STATE_TEXT[post.state] ?? "Příspěvek"}
        subtitle={`${post.title}  ·  ${round?.requestedBy ? `Ke kontrole od ${round.requestedBy}` : author}`}
        actions={
          canEdit ? (
            <Link href={first ? LIVE.variant(post.id, first.network, first.id) : LIVE.brief(post.id)} className={buttonClass("secondary")}>
              <PencilIcon size={16} strokeWidth={1.1083} />
              Upravit v editoru
            </Link>
          ) : undefined
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date: post.date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={waiting ? 3 : post.state === "changes_requested" ? 1 : 4}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="grid min-w-0 flex-1 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {post.variants.map((v) => {
            const pub = manual.find((m) => m.variantId === v.id);
            return (
              <article key={v.id} aria-label={NETWORK_LABEL[v.network]} className="flex flex-col rounded-[16px] border border-line bg-paper p-3 shadow-[var(--shadow-card)]">
                <div className="flex items-center gap-2">
                  <NetworkBadge network={v.network} size={22} />
                  <h2 className="min-w-0 flex-1 truncate text-[14px] leading-[19px] font-bold text-ink">{v.account.name}</h2>
                  <span className="flex h-6 items-center rounded-[7px] bg-well px-2 text-[11px] font-bold whitespace-nowrap text-text">
                    {POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}
                  </span>
                </div>
                <div className="mt-3 aspect-[4/3] overflow-hidden rounded-[10px] bg-well">
                  {image?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed URL
                    <img src={image.url} alt="" className="size-full object-cover" />
                  ) : (
                    <p className="flex size-full items-center justify-center text-[15px] font-semibold text-muted">{post.media.length ? "Video" : "Bez fotky"}</p>
                  )}
                </div>
                <p className="mt-3 text-[13px] leading-[19px] font-medium whitespace-pre-line text-text">
                  {v.caption || <span className="text-muted">Bez textu</span>}
                </p>
                {waiting && missing(post, v) && (
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] leading-[17px] font-bold text-primary">
                    <AlertIcon size={14} />
                    {missing(post, v)}
                  </p>
                )}
                <p className="mt-auto flex items-center justify-between border-t border-line pt-2.5 text-[13px] font-bold text-ink">
                  {post.date ? weekdayShortDate(fromKey(post.date)) : "Bez data"}
                  <span className="text-[16px] text-primary">{v.time}</span>
                </p>

                {waiting && canDecide && (
                  <div className="mt-[16px]">
                    <div role="radiogroup" aria-label={`Rozhodnutí: ${NETWORK_LABEL[v.network]}`} className="flex gap-[8px]">
                      {(["approved", "changes_requested"] as Decision[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          role="radio"
                          aria-checked={decisions[v.id] === d}
                          onClick={() => setDecisions({ ...decisions, [v.id]: d })}
                          className={clsx(
                            "h-9 flex-1 rounded-[9px] border text-[13px] font-bold transition-colors",
                            decisions[v.id] === d ? (d === "approved" ? "border-green bg-mint text-green" : "border-primary bg-hint text-primary") : "border-line bg-paper text-muted",
                            FOCUS,
                          )}
                        >
                          {d === "approved" ? "Schválit" : "Vrátit"}
                        </button>
                      ))}
                    </div>
                    {decisions[v.id] === "changes_requested" && (
                      <textarea
                        aria-label={`Co upravit: ${NETWORK_LABEL[v.network]}`}
                        value={comments[v.id] ?? ""}
                        onChange={(e) => setComments({ ...comments, [v.id]: e.target.value })}
                        placeholder="Co má autor upravit?"
                        className="mt-[10px] h-[80px] w-full resize-none rounded-[10px] border border-line bg-well px-[12px] py-[8px] text-[15px] leading-[22px] font-medium text-ink outline-none focus-visible:border-primary"
                      />
                    )}
                  </div>
                )}

                {pub && (
                  <div className="mt-[16px] flex flex-col gap-[8px]">
                    <label className="text-[13px] font-semibold text-muted">
                      Odkaz na vydaný příspěvek (nepovinné)
                      <input
                        type="url"
                        value={links[pub.id] ?? ""}
                        onChange={(e) => setLinks({ ...links, [pub.id]: e.target.value })}
                        placeholder="https://"
                        className={clsx("mt-[6px] h-[40px] w-full rounded-[10px] border border-line bg-well px-[10px] text-[14px] text-ink", FOCUS)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => confirm(pub.id)}
                      disabled={pending}
                      className={clsx("flex h-[44px] items-center justify-center gap-2 rounded-[10px] bg-primary text-[15px] font-bold text-on-primary disabled:opacity-60", FOCUS)}
                    >
                      <CheckIcon />
                      Potvrdit vydání
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <section aria-labelledby="rozhodnuti" className="flex w-full shrink-0 flex-col rounded-[16px] border border-line bg-paper p-5 shadow-[var(--shadow-card)] lg:w-[340px]">
          <h2 id="rozhodnuti" className="text-[16px] leading-[22px] font-bold tracking-[-0.02em] text-ink">
            {waiting ? "Tvoje rozhodnutí" : STATE_TEXT[post.state] ?? "Stav"}
          </h2>
          {round?.decideBy && waiting && (
            <>
              <p className="mt-3 text-[12px] font-semibold text-muted">Termín pro schválení</p>
              <p className="mt-1 text-[15px] font-bold text-ink">{`${longDate(fromKey(round.decideBy.slice(0, 10)))} ${round.decideBy.slice(11)}`}</p>
            </>
          )}
          {round?.note && (
            <>
              <h3 className="mt-4 text-[13px] font-bold text-primary">Poznámka od autora</h3>
              <p className="mt-1 text-[14px] leading-[21px] font-medium whitespace-pre-line text-ink">{round.note}</p>
            </>
          )}
          {!waiting && round?.decision === "changes_requested" && round.comment && (
            <>
              <h3 className="mt-4 text-[13px] font-bold text-primary">Co upravit</h3>
              <p className="mt-1 text-[14px] leading-[21px] font-medium whitespace-pre-line text-ink">{round.comment}</p>
            </>
          )}

          <p className="mt-4 text-[13px] leading-[19px] font-semibold text-text">
            {waiting
              ? canDecide
                ? returning
                  ? "Vrácený příspěvek se nevydá, dokud autor neodevzdá novou verzi."
                  : `Schválením naplánuješ ${post.variants.length > 1 ? "všechny sítě" : "příspěvek"} na ${post.date ? weekdayShortDate(fromKey(post.date)).replace(/\.$/, "") : "zvolený den"}.`
                : "Příspěvek čeká na rozhodnutí schvalovatele."
              : post.state === "scheduled"
                ? "Příspěvek je v plánu a vydá se automaticky."
                : post.state === "changes_requested"
                  ? "Autor teď příspěvek upravuje."
                  : ""}
          </p>
          {error && (
            <p role="alert" className="mt-[12px] text-[14px] font-semibold text-primary">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-4">
            {waiting && canDecide && (
              <button
                type="button"
                onClick={decide}
                disabled={pending}
                className={buttonClass("primary", "w-full")}
              >
                {returning ? <SendIcon size={18} strokeWidth={1.6625} /> : <CheckIcon />}
                {pending ? "Ukládám…" : returning ? "Odeslat komentář a vrátit" : "Schválit a naplánovat"}
              </button>
            )}
            <Link href="/schvalovani" className={buttonClass("outline", "w-full")}>
              Zpět na schvalování
            </Link>
            <Link href="/plan" className={buttonClass("ghost", "w-full")}>
              Otevřít plán
            </Link>
          </div>
        </section>
      </div>
    </FlowPage>
  );
}
