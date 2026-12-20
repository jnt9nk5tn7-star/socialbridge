"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmManualAction, decideAction } from "@/app/(app)/schvalovani/actions";
import { LIVE, liveSteps } from "@/components/editor/live/shared";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { PostStepper } from "@/components/editor/PostStepper";
import { variantsCount } from "@/components/editor/routes";
import { CheckIcon, PencilIcon, SendIcon } from "@/components/icons";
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
}: {
  post: EditorPost;
  author: string;
  approver: string;
  round: ApprovalRound | null;
  manual: { id: string; variantId: string }[];
  canDecide: boolean;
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
    <>
      <EditorHeader
        backHref="/schvalovani"
        backLabel="Zpět na schvalování"
        title={waiting ? "Kontrola příspěvku" : manual.length ? "Potvrzení vydání" : STATE_TEXT[post.state] ?? "Příspěvek"}
        subtitle={`${post.title}    /    ${round?.requestedBy ? `Ke kontrole od ${round.requestedBy}` : author}`}
        actionsTop={10}
        actions={
          <Link
            href={first ? LIVE.variant(post.id, first.network, first.id) : LIVE.brief(post.id)}
            className={clsx("flex h-11 w-[195px] items-center justify-center gap-2 rounded-[12px] border border-line bg-paper text-[15px] font-semibold text-ink transition-colors hover:bg-hint", FOCUS)}
          >
            <PencilIcon size={18} strokeWidth={1.1083} />
            Upravit v editoru
          </Link>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date: post.date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={waiting ? 3 : post.state === "changes_requested" ? 1 : 4}
        queueHref="/schvalovani"
      />

      <div className="mt-[22px] flex gap-5">
        <div className="flex min-w-0 flex-1 gap-5 overflow-x-auto pb-2">
          {post.variants.map((v) => {
            const pub = manual.find((m) => m.variantId === v.id);
            return (
              <article key={v.id} aria-label={NETWORK_LABEL[v.network]} className="flex w-[420px] shrink-0 flex-col rounded-[20px] border border-line bg-paper px-[20px] pt-[18px] pb-[20px] shadow-[var(--shadow-card)]">
                <div className="flex h-[41px] items-center gap-[10px]">
                  <NetworkBadge network={v.network} size={26} />
                  <h2 className="truncate text-[18px] leading-[25px] font-bold tracking-[-0.014em] text-ink">{v.account.name}</h2>
                  <span className="flex h-7 items-center rounded-[9px] bg-well px-[10px] text-[12px] font-bold whitespace-nowrap text-text">
                    {POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}
                  </span>
                </div>
                <div className="mt-[16px] h-[260px] overflow-hidden rounded-[12px] bg-well">
                  {image?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed URL
                    <img src={image.url} alt="" className="size-full object-cover" />
                  ) : (
                    <p className="flex size-full items-center justify-center text-[15px] font-semibold text-muted">{post.media.length ? "Video" : "Bez fotky"}</p>
                  )}
                </div>
                <p className="mt-[18px] min-h-[96px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] whitespace-pre-line text-text">
                  {v.caption || <span className="text-muted">Bez textu</span>}
                </p>
                <p className="mt-[12px] flex items-center justify-between border-t border-line pt-[14px] text-[15px] font-bold text-ink">
                  {post.date ? weekdayShortDate(fromKey(post.date)) : "Bez data"}
                  <span className="text-[20px] text-primary">{v.time}</span>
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
                            "h-[40px] flex-1 rounded-[10px] border text-[14px] font-bold transition-colors",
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

        <section aria-labelledby="rozhodnuti" className="flex w-[464px] shrink-0 flex-col rounded-[18px] border border-line bg-paper px-[26px] pt-[28px] pb-[30px]">
          <h2 id="rozhodnuti" className="text-[25px] leading-[34px] font-bold tracking-[-0.025em] text-ink">
            {waiting ? "Tvoje rozhodnutí" : STATE_TEXT[post.state] ?? "Stav"}
          </h2>
          {round?.decideBy && waiting && (
            <>
              <p className="mt-[20px] text-[14px] font-medium text-muted">Termín pro schválení</p>
              <p className="mt-[6px] text-[19px] font-bold text-ink">{`${longDate(fromKey(round.decideBy.slice(0, 10)))} ${round.decideBy.slice(11)}`}</p>
            </>
          )}
          {round?.note && (
            <>
              <h3 className="mt-[22px] text-[15px] font-bold text-primary">Poznámka od autora</h3>
              <p className="mt-[8px] text-[17px] leading-[26px] font-medium whitespace-pre-line text-ink">{round.note}</p>
            </>
          )}
          {!waiting && round?.decision === "changes_requested" && round.comment && (
            <>
              <h3 className="mt-[22px] text-[15px] font-bold text-primary">Co upravit</h3>
              <p className="mt-[8px] text-[17px] leading-[26px] font-medium whitespace-pre-line text-ink">{round.comment}</p>
            </>
          )}

          <p className="mt-[22px] text-[15px] leading-[21px] font-semibold text-text">
            {waiting
              ? canDecide
                ? returning
                  ? "Vrácený příspěvek se nevydá, dokud autor neodevzdá novou verzi."
                  : `Schválením naplánuješ ${post.variants.length > 1 ? "všechny sítě" : "příspěvek"} na ${post.date ? weekdayShortDate(fromKey(post.date)) : "zvolený den"}.`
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

          <div className="mt-auto flex flex-col gap-[12px] pt-[24px]">
            {waiting && canDecide && (
              <button
                type="button"
                onClick={decide}
                disabled={pending}
                className={clsx("flex h-[50px] items-center justify-center gap-2 rounded-[12px] bg-primary text-[15px] font-bold text-on-primary transition-[filter] hover:brightness-[1.06] disabled:opacity-60", FOCUS)}
              >
                {returning ? <SendIcon size={18} strokeWidth={1.6625} /> : <CheckIcon />}
                {pending ? "Ukládám…" : returning ? "Odeslat komentář a vrátit" : "Schválit a naplánovat"}
              </button>
            )}
            <Link href="/schvalovani" className={clsx("flex h-[49px] items-center justify-center rounded-[12px] border border-primary/40 bg-paper text-[15px] font-bold text-primary hover:bg-hint", FOCUS)}>
              Zpět na schvalování
            </Link>
            <Link href="/plan" className={clsx("flex h-[44px] items-center justify-center rounded-[12px] text-[15px] font-semibold text-muted hover:bg-well", FOCUS)}>
              Otevřít plán
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
