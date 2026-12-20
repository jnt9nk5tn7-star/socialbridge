"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState, useTransition } from "react";
import { requestApprovalAction } from "@/app/(app)/prispevky/actions";
import { CalendarIcon, PencilIcon, SendIcon, SmallTickIcon, TickCircleIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { EditorHeader } from "../EditorHeader";
import { PostStepper } from "../PostStepper";
import { variantsCount } from "../routes";
import { LIVE, liveSteps } from "./shared";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const STATE_TEXT: Record<string, string> = {
  pending_approval: "Čeká na schválení",
  scheduled: "Naplánováno",
  published: "Vydáno",
  changes_requested: "Vráceno k úpravám",
  awaiting_confirmation: "Čeká na ruční vydání",
  draft: "Koncept",
};

/** One variant as it will go out: picture, text, day and time. */
function VariantCard({ post, variant, done }: { post: EditorPost; variant: EditorPost["variants"][number]; done: boolean }) {
  const image = post.media.find((m) => m.kind === "image");
  return (
    <article aria-label={NETWORK_LABEL[variant.network]} className="relative flex h-[704px] w-[420px] shrink-0 flex-col rounded-[20px] border border-line bg-paper px-[20px] pt-[18px] pb-[20px] shadow-[var(--shadow-card)]">
      <div className="flex h-[41px] items-center gap-[10px]">
        <NetworkBadge network={variant.network} size={26} />
        <h2 className="truncate text-[18px] leading-[25px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">{variant.account.name}</h2>
        <span className="flex h-7 items-center rounded-[9px] bg-well px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-text">
          {POST_FORMAT_LABEL[variant.format as PostFormat] ?? variant.format}
        </span>
      </div>
      <div className="mt-[20px] h-[292px] w-[378px] overflow-hidden rounded-[12px] bg-well">
        {image?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL
          <img src={image.url} alt="" className="size-full object-cover" />
        ) : (
          <p className="flex size-full items-center justify-center text-[15px] font-semibold text-muted">{post.media.length ? "Video" : "Bez fotky"}</p>
        )}
      </div>
      <p className="mt-[22px] line-clamp-6 w-[378px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] whitespace-pre-line text-text">
        {variant.caption || <span className="text-muted">Bez textu</span>}
      </p>
      <span aria-hidden="true" className="mt-auto h-px w-[378px] bg-line" />
      <div className="mt-[20px] flex items-center justify-between">
        <p className="text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">{post.date ? longDate(fromKey(post.date)) : "Bez data"}</p>
        <p className="text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-primary">{variant.time}</p>
      </div>
      <p className="mt-[10px] flex h-8 items-center gap-2 text-[14px] leading-[19px] font-bold tracking-[-0.004em] whitespace-nowrap text-green">
        <TickCircleIcon strokeWidth={1.3875} />
        {done ? STATE_TEXT[post.state] ?? "Připraveno" : variant.caption ? "Připraveno k vydání" : "Chybí text"}
      </p>
    </article>
  );
}

/**
 * "10 / Žádost o schválení" and "12 / Termíny potvrzeny" on real data. The approver comes from
 * the workspace's owners, admins and approvers; owners and admins may also plan straight away.
 */
export function LiveRequest({
  post,
  author,
  approvers,
  canSkip,
  requiresApproval,
  stage,
}: {
  post: EditorPost;
  author: string;
  approvers: { id: string; name: string }[];
  canSkip: boolean;
  requiresApproval: boolean;
  stage: "request" | "done";
}) {
  const [approverId, setApproverId] = useState(post.approverId ?? approvers[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [decideBy, setDecideBy] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const first = post.variants[0];
  const editor = first ? LIVE.variant(post.id, first.network, first.id) : LIVE.brief(post.id);
  const approverName = approvers.find((a) => a.id === (post.approverId ?? approverId))?.name ?? "";

  function send(skipApproval: boolean) {
    setError(undefined);
    startTransition(async () => {
      const result = await requestApprovalAction({
        postId: post.id,
        approverId: approverId || null,
        note,
        decideBy: decideBy ? new Date(decideBy).toISOString() : null,
        skipApproval,
      });
      if (result?.error) setError(result.error);
    });
  }

  const done = stage === "done";
  const header = done
    ? { title: post.state === "scheduled" ? "Příspěvek je v plánu" : "Žádost je odeslaná", back: { href: "/plan", label: "Zpět do plánu" } }
    : { title: "Odeslat ke schválení", back: { href: LIVE.terms(post.id), label: "Zpět na termíny" } };

  return (
    <>
      <EditorHeader
        backHref={header.back.href}
        backLabel={header.back.label}
        title={header.title}
        subtitle={`${post.title}    /    ${post.date ? longDate(fromKey(post.date)) : "Bez termínu"}`}
        actionsTop={18}
        actions={
          <span className="mt-[3px] flex h-[30px] items-center gap-[6px] rounded-[10px] bg-mint px-[12px] text-[13px] leading-[18px] font-bold text-green">
            <SmallTickIcon strokeWidth={1.07917} />
            {STATE_TEXT[post.state] ?? post.state}
          </span>
        }
      />
      <PostStepper
        className="mt-[15px]"
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date: post.date, approver: approverName, firstVariant: first && { network: first.network, id: first.id } })}
        active={done ? 4 : 3}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-[22px] flex gap-5">
        <div className="flex min-w-0 flex-1 gap-5 overflow-x-auto pb-2">
          {post.variants.map((variant) => (
            <VariantCard key={variant.id} post={post} variant={variant} done={done} />
          ))}
        </div>

        <section aria-labelledby="rozhodnuti" className="relative flex h-[704px] w-[464px] shrink-0 flex-col rounded-[18px] border border-line bg-paper px-[26px] pt-[28px] pb-[34px]">
          <h2 id="rozhodnuti" className="text-[25px] leading-[34px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
            {done ? "Všechno připraveno" : "Kdo příspěvek schválí?"}
          </h2>

          {done ? (
            <>
              <p className="mt-[25px] text-[17px] leading-[26px] font-medium tracking-[-0.014em] text-ink">
                {post.state === "scheduled"
                  ? "Příspěvek se vydá automaticky ve zvolených časech. Každá síť dostane vlastní stav a své výsledky."
                  : `${approverName || "Schvalovatel"} dostal příspěvek ke kontrole. Do schválení se nic nezveřejní.`}
              </p>
              <div className="mt-auto flex flex-col gap-[15px]">
                <Link
                  href="/plan"
                  className={clsx("flex h-[50px] items-center justify-center gap-2 rounded-[12px] bg-primary text-[15px] font-bold text-on-primary transition-[filter] hover:brightness-[1.06]", FOCUS)}
                >
                  <CalendarIcon />
                  Zobrazit v plánu
                </Link>
                <Link
                  href="/schvalovani"
                  className={clsx("flex h-[49px] items-center justify-center gap-2 rounded-[12px] border border-primary/40 bg-paper text-[15px] font-bold text-primary transition-colors hover:bg-hint", FOCUS)}
                >
                  Přejít na schvalování
                </Link>
              </div>
            </>
          ) : (
            <>
              {approvers.length ? (
                <label className="mt-[25px] flex flex-col gap-[8px] text-[14px] leading-[19px] font-medium text-muted">
                  Schvalovatel
                  <select
                    value={approverId}
                    onChange={(e) => setApproverId(e.target.value)}
                    className={clsx("h-[56px] rounded-[14px] border border-line bg-well px-[15px] text-[17px] font-bold text-ink", FOCUS)}
                  >
                    {approvers.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="mt-[25px] rounded-[14px] bg-well px-[17px] py-[16px] text-[15px] leading-[21px] font-medium text-text">
                  V prostoru zatím není nikdo, kdo může schvalovat. Pozvi kolegu v Nastavení › Uživatelé.
                </p>
              )}
              <label className="mt-[18px] flex flex-col gap-[8px] text-[14px] leading-[19px] font-medium text-muted">
                Termín pro schválení
                <input
                  type="datetime-local"
                  value={decideBy}
                  onChange={(e) => setDecideBy(e.target.value)}
                  className={clsx("h-[46px] rounded-[12px] border border-line bg-well px-[12px] text-[16px] font-bold text-ink", FOCUS)}
                />
              </label>
              <span aria-hidden="true" className="mt-[22px] h-px w-full bg-line" />
              <label htmlFor="request-note" className="mt-[20px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-primary">
                Poznámka pro schvalovatele
              </label>
              <textarea
                id="request-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={2000}
                placeholder="Na co se má podívat, co je důležité…"
                className={clsx("mt-[10px] h-[110px] resize-none rounded-[12px] border border-line bg-well px-[14px] py-[10px] text-[16px] leading-[24px] font-medium text-ink outline-none focus-visible:border-primary")}
              />
              <p className="mt-[16px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-text">
                {requiresApproval ? "Do schválení se nic nezveřejní." : "Schválení v tomto prostoru není povinné."}
              </p>
              {error && (
                <p role="alert" className="mt-[10px] text-[14px] leading-[19px] font-semibold text-primary">
                  {error}
                </p>
              )}
              <div className="mt-auto flex flex-col gap-[12px]">
                <button
                  type="button"
                  onClick={() => send(false)}
                  disabled={pending || !approvers.length}
                  className={clsx("flex h-[50px] items-center justify-center gap-2 rounded-[12px] bg-primary text-[15px] font-bold text-on-primary transition-[filter] hover:brightness-[1.06] disabled:opacity-60", FOCUS)}
                >
                  <SendIcon size={18} strokeWidth={1.6625} />
                  {pending ? "Odesílám…" : "Odeslat žádost"}
                </button>
                {canSkip && (
                  <button
                    type="button"
                    onClick={() => send(true)}
                    disabled={pending}
                    className={clsx("flex h-[49px] items-center justify-center gap-2 rounded-[12px] border border-primary/40 bg-paper text-[15px] font-bold text-primary transition-colors hover:bg-hint disabled:opacity-60", FOCUS)}
                  >
                    <CalendarIcon />
                    Naplánovat bez schválení
                  </button>
                )}
                <Link
                  href={editor}
                  className={clsx("flex h-[44px] items-center justify-center gap-2 rounded-[12px] text-[15px] font-semibold text-muted transition-colors hover:bg-well", FOCUS)}
                >
                  <PencilIcon size={18} strokeWidth={1.1083} />
                  Zpět k úpravám
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
