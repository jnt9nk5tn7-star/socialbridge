"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState, useTransition } from "react";
import { requestApprovalAction } from "@/app/(app)/prispevky/actions";
import { AlertIcon, CalendarIcon, PencilIcon, SendIcon, SmallTickIcon, TickCircleIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import type { EditorPost } from "@/lib/data/editor";
import { POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { variantsCount } from "../routes";
import { LIVE, liveSteps, missing } from "./shared";
import { buttonClass, Card, FlowPage, FOCUS, FormError, LiveHeader, LiveStepper } from "./ui";

const STATE_TEXT: Record<string, string> = {
  pending_approval: "Čeká na schválení",
  scheduled: "Naplánováno",
  published: "Vydáno",
  changes_requested: "Vráceno k úpravám",
  awaiting_confirmation: "Čeká na ruční vydání",
  draft: "Koncept",
};

const FIELD = clsx("rounded-[10px] border border-line bg-well px-3 text-[14px] font-bold text-ink", FOCUS);

/** One variant as it will go out: picture, text, day and time. */
function VariantCard({ post, variant, done }: { post: EditorPost; variant: EditorPost["variants"][number]; done: boolean }) {
  const image = post.media.find((m) => m.kind === "image");
  const problem = done ? null : missing(post, variant);
  return (
    <article aria-label={variant.account.name} className="flex flex-col rounded-[16px] border border-line bg-paper p-3 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-2">
        <NetworkBadge network={variant.network} size={22} />
        <h2 className="min-w-0 flex-1 truncate text-[14px] leading-[19px] font-bold text-ink">{variant.account.name}</h2>
        <span className="flex h-6 items-center rounded-[7px] bg-well px-2 text-[11px] leading-[15px] font-bold whitespace-nowrap text-text">
          {POST_FORMAT_LABEL[variant.format as PostFormat] ?? variant.format}
        </span>
      </div>
      <div className="mt-3 aspect-[4/3] w-full overflow-hidden rounded-[10px] bg-well">
        {image?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL
          <img src={image.url} alt="" className="size-full object-cover" />
        ) : (
          <p className="flex size-full items-center justify-center text-[13px] font-semibold text-muted">{post.media.length ? "Video" : "Bez fotky"}</p>
        )}
      </div>
      <p className="mt-3 line-clamp-4 text-[13px] leading-[19px] font-medium whitespace-pre-line text-text">
        {variant.caption || <span className="text-muted">Bez textu</span>}
      </p>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-2.5">
        <p className="text-[13px] leading-[18px] font-bold text-ink">{post.date ? longDate(fromKey(post.date)) : "Bez data"}</p>
        <p className="text-[16px] leading-[22px] font-bold text-primary">{variant.time}</p>
      </div>
      <p className={clsx("mt-1.5 flex items-center gap-1.5 text-[12px] leading-[17px] font-bold", problem ? "text-primary" : "text-green")}>
        {problem ? <AlertIcon size={14} /> : <TickCircleIcon strokeWidth={1.3875} />}
        {done ? (STATE_TEXT[post.state] ?? "Připraveno") : (problem ?? "Připraveno k vydání")}
      </p>
    </article>
  );
}

/**
 * "10 / Žádost o schválení" and "12 / Termíny potvrzeny" on real data. The approver comes from
 * the workspace's owners, admins and approvers; owners and admins may also plan straight away.
 * Where approval is not required, planning is the main action.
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
  const [askAnyway, setAskAnyway] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const first = post.variants[0];
  const editor = first ? LIVE.variant(post.id, first.network, first.id) : LIVE.brief(post.id);
  const approverName = approvers.find((a) => a.id === (post.approverId ?? approverId))?.name ?? "";
  const problems = post.variants.map((v) => missing(post, v)).filter(Boolean);
  const blocked = problems.length > 0;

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
  // Planning leads when approval is optional, or when a manager has nobody else to ask.
  const planFirst = canSkip && (!requiresApproval || !approvers.length) && !askAnyway;
  const header = done
    ? { title: post.state === "scheduled" ? "Příspěvek je v plánu" : "Žádost je odeslaná", back: { href: "/plan", label: "Zpět do plánu" } }
    : { title: planFirst ? "Kontrola a naplánování" : "Odeslat ke schválení", back: { href: LIVE.terms(post.id), label: "Zpět na termíny" } };

  const requestButton = (tone: "primary" | "outline") => (
    <button
      type="button"
      onClick={() => (planFirst ? setAskAnyway(true) : send(false))}
      disabled={pending || blocked || !approvers.length}
      className={buttonClass(tone, "w-full")}
    >
      <SendIcon size={16} strokeWidth={1.6625} />
      {pending && tone === "primary" ? "Odesílám…" : planFirst ? "Přesto poslat ke schválení" : "Odeslat žádost"}
    </button>
  );
  const planButton = (tone: "primary" | "outline") => (
    <button type="button" onClick={() => send(true)} disabled={pending || blocked} className={buttonClass(tone, "w-full")}>
      <CalendarIcon />
      {pending && tone === "primary" ? "Plánuji…" : planFirst ? "Naplánovat" : "Naplánovat bez schválení"}
    </button>
  );

  return (
    <FlowPage>
      <LiveHeader
        backHref={header.back.href}
        backLabel={header.back.label}
        title={header.title}
        subtitle={`${post.title}  ·  ${post.date ? longDate(fromKey(post.date)) : "Bez termínu"}`}
        actions={
          done ? (
            <span className="flex h-7 items-center gap-1.5 rounded-[9px] bg-mint px-2.5 text-[12px] leading-[17px] font-bold text-green">
              <SmallTickIcon strokeWidth={1.07917} />
              {STATE_TEXT[post.state] ?? post.state}
            </span>
          ) : undefined
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date: post.date, approver: approverName, firstVariant: first && { network: first.network, id: first.id } })}
        active={done ? 4 : 3}
        fullHref={LIVE.timeline(post.id)}
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="grid min-w-0 flex-1 grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {post.variants.map((variant) => (
            <VariantCard key={variant.id} post={post} variant={variant} done={done} />
          ))}
        </div>

        <Card labelledBy="rozhodnuti" className="flex w-full shrink-0 flex-col lg:w-[340px]">
          <h2 id="rozhodnuti" className="text-[16px] leading-[22px] font-bold tracking-[-0.02em] text-ink">
            {done ? (post.state === "scheduled" ? "Všechno připraveno" : "Co bude dál") : planFirst ? "Vše sedí?" : "Kdo příspěvek schválí?"}
          </h2>

          {done ? (
            <>
              <p className="mt-2 text-[14px] leading-[21px] font-medium text-text">
                {post.state === "scheduled"
                  ? "Příspěvek se vydá automaticky ve zvolených časech. Každá síť dostane vlastní stav a své výsledky."
                  : `${approverName ? `Ke kontrole ho má ${approverName}.` : "Příspěvek čeká na kontrolu."} Do schválení se nic nezveřejní.`}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link href="/plan" className={buttonClass("primary", "w-full")}>
                  <CalendarIcon />
                  Zobrazit v plánu
                </Link>
                {post.state === "pending_approval" && (
                  <Link href="/schvalovani" className={buttonClass("outline", "w-full")}>
                    Přejít na schvalování
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              {planFirst && (
                <p className="mt-2 text-[13px] leading-[19px] font-medium text-muted">
                  {requiresApproval ? (
                    <>
                      V prostoru zatím není nikdo další, kdo může schvalovat. Jako správce příspěvek naplánuješ rovnou.{" "}
                      <Link href="/nastaveni/uzivatele/pozvat" className={clsx("rounded font-bold text-primary hover:underline", FOCUS)}>
                        Pozvat schvalovatele
                      </Link>
                    </>
                  ) : (
                    "Schválení v tomto prostoru není povinné. Příspěvek se vydá automaticky ve zvolených časech."
                  )}
                </p>
              )}
              {!planFirst &&
                (approvers.length ? (
                  <label className="mt-3 flex flex-col gap-1.5 text-[12px] leading-[17px] font-semibold text-muted">
                    Schvalovatel
                    <select value={approverId} onChange={(e) => setApproverId(e.target.value)} className={clsx(FIELD, "h-10")}>
                      {approvers.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="mt-3 rounded-[10px] bg-well px-3 py-2.5 text-[13px] leading-[19px] font-medium text-text">
                    V prostoru zatím není nikdo další, kdo může schvalovat.{" "}
                    <Link href="/nastaveni/uzivatele/pozvat" className={clsx("rounded font-bold text-primary hover:underline", FOCUS)}>
                      Pozvat kolegu
                    </Link>
                  </p>
                ))}
              {!planFirst && approvers.length > 0 && (
                <>
                  <label className="mt-3 flex flex-col gap-1.5 text-[12px] leading-[17px] font-semibold text-muted">
                    Rozhodnout do (nepovinné)
                    <input type="datetime-local" value={decideBy} onChange={(e) => setDecideBy(e.target.value)} className={clsx(FIELD, "h-10")} />
                  </label>
                  <label htmlFor="request-note" className="mt-3 text-[12px] leading-[17px] font-semibold text-muted">
                    Poznámka pro schvalovatele
                  </label>
                  <textarea
                    id="request-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={2000}
                    placeholder="Na co se má podívat, co je důležité…"
                    className="mt-1.5 h-[88px] resize-none rounded-[10px] border border-line bg-well px-3 py-2 text-[14px] leading-[21px] font-medium text-ink outline-none focus-visible:border-primary"
                  />
                  {requiresApproval && !canSkip && <p className="mt-2 text-[12px] leading-[17px] font-semibold text-text">Do schválení se nic nezveřejní.</p>}
                </>
              )}
              {problems.length > 0 && (
                <p className="mt-3 flex items-start gap-1.5 rounded-[10px] bg-hint px-3 py-2 text-[12px] leading-[17px] font-semibold text-primary">
                  <AlertIcon size={14} />
                  Některé síti něco chybí. Doplň to, než příspěvek naplánuješ nebo pošleš ke schválení.
                </p>
              )}
              <div className="mt-4 flex flex-col gap-2">
                <FormError>{error}</FormError>
                {planFirst ? (
                  <>
                    {planButton("primary")}
                    {approvers.length > 0 && requestButton("outline")}
                  </>
                ) : (
                  <>
                    {requestButton("primary")}
                    {canSkip && planButton("outline")}
                    {askAnyway && (
                      <button type="button" onClick={() => setAskAnyway(false)} className={buttonClass("ghost", "w-full")}>
                        Neposílat ke schválení
                      </button>
                    )}
                  </>
                )}
                <Link href={editor} className={buttonClass("ghost", "w-full")}>
                  <PencilIcon size={16} strokeWidth={1.1083} />
                  Zpět k úpravám
                </Link>
              </div>
            </>
          )}
        </Card>
      </div>
    </FlowPage>
  );
}
