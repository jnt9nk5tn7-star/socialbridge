import clsx from "clsx";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate, weekdayShortDate } from "@/lib/calendar";
import type { EditorPost, PostEvent, PostPublication } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { FlowHeader, Panel } from "../parts";
import { PostStepper } from "../PostStepper";
import { variantsCount } from "../routes";
import { LIVE, liveSteps } from "./shared";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const PUBLICATION_TEXT: Record<string, { text: string; tone: string }> = {
  queued: { text: "Čeká na čas vydání", tone: "bg-well text-text" },
  publishing: { text: "Vydává se", tone: "bg-hint text-primary" },
  processing: { text: "Síť zpracovává", tone: "bg-hint text-primary" },
  awaiting_confirmation: { text: "Čeká na ruční vydání", tone: "bg-hint text-primary" },
  published: { text: "Vydáno", tone: "bg-mint text-green" },
  failed: { text: "Nepodařilo se", tone: "bg-hint text-primary" },
  canceled: { text: "Zrušeno", tone: "bg-well text-muted" },
};

const POST_STAGE: Record<string, number> = { draft: 1, changes_requested: 1, pending_approval: 3, scheduled: 4, awaiting_confirmation: 4, published: 5 };

/**
 * "O05 / Časová osa příspěvku" on real data, also behind "Historie úprav", "Den vydání" and
 * "Výsledek": where the post is, each network's publication and everything that happened to it.
 */
export function LiveTimeline({
  post,
  author,
  approver,
  publications,
  events,
  title = "Časová osa příspěvku",
}: {
  post: EditorPost;
  author: string;
  approver: string;
  publications: PostPublication[];
  events: PostEvent[];
  title?: string;
}) {
  const first = post.variants[0];
  const active = POST_STAGE[post.state] ?? 0;
  return (
    <>
      <FlowHeader
        backHref={post.state === "draft" || post.state === "changes_requested" ? LIVE.brief(post.id) : "/plan"}
        backLabel="Zpět"
        title={title}
        subtitle={`${post.title}    /    ${post.date ? longDate(fromKey(post.date)) : "Bez termínu"}`}
      />
      <PostStepper
        className="mt-[17px]"
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date: post.date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={active}
      />

      <div className="mt-[21px] flex gap-[20px]">
        <Panel label="Vydání podle sítí" className="w-[760px] px-[25px] py-[22px]">
          <p className="text-[12px] leading-[17px] font-bold tracking-[0.05em] text-primary">VYDÁNÍ PODLE SÍTÍ</p>
          <ul className="mt-[16px] flex flex-col gap-[12px]">
            {post.variants.map((v) => {
              const pub = publications.find((p) => p.variantId === v.id);
              const status = pub ? PUBLICATION_TEXT[pub.status] ?? { text: pub.status, tone: "bg-well text-text" } : { text: post.state === "published" ? "Vydáno" : "Zatím nenaplánováno", tone: "bg-well text-muted" };
              return (
                <li key={v.id} className="rounded-[13px] bg-well px-[16px] py-[14px]">
                  <div className="flex items-center gap-[12px]">
                    <NetworkBadge network={v.network} size={26} />
                    <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                      <span className="truncate text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-ink">{v.account.name}</span>
                      <span className="text-[13px] leading-[18px] font-medium text-muted">
                        {`${NETWORK_LABEL[v.network]}  ·  ${POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}  ·  ${
                          pub ? `${weekdayShortDate(fromKey(pub.date))} ${pub.time}` : post.date ? `${weekdayShortDate(fromKey(post.date))} ${v.time}` : "bez data"
                        }`}
                      </span>
                    </span>
                    <span className={clsx("flex h-[28px] items-center rounded-[9px] px-[10px] text-[12px] leading-[17px] font-bold whitespace-nowrap", status.tone)}>
                      {status.text}
                    </span>
                  </div>
                  {pub?.error && <p className="mt-[8px] text-[13px] leading-[18px] font-medium text-primary">{pub.error}</p>}
                  {pub?.permalink && (
                    <a href={pub.permalink} target="_blank" rel="noreferrer" className={clsx("mt-[8px] inline-block rounded-[6px] text-[14px] font-bold text-primary hover:underline", FOCUS)}>
                      Otevřít na síti  ↗
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {post.state === "published" && (
            <p className="mt-[18px] text-[14px] leading-[21px] font-medium text-muted">Výsledky se stahují ze sítí průběžně. Souhrn po 72 hodinách najdeš ve Výsledcích.</p>
          )}
          <div className="mt-[20px] flex gap-[12px]">
            {(post.state === "draft" || post.state === "changes_requested") && (
              <Link href={LIVE.brief(post.id)} className={clsx("flex h-[44px] items-center rounded-[10px] bg-primary px-[18px] text-[15px] font-bold text-on-primary", FOCUS)}>
                Pokračovat v úpravách
              </Link>
            )}
            <Link href="/plan" className={clsx("flex h-[44px] items-center rounded-[10px] border border-line bg-paper px-[18px] text-[15px] font-bold text-text hover:bg-hint", FOCUS)}>
              Zobrazit v plánu
            </Link>
            {post.state === "published" && (
              <Link href="/vysledky" className={clsx("flex h-[44px] items-center rounded-[10px] border border-line bg-paper px-[18px] text-[15px] font-bold text-text hover:bg-hint", FOCUS)}>
                Výsledky
              </Link>
            )}
          </div>
        </Panel>

        <Panel label="Historie" className="flex-1 px-[25px] py-[22px]">
          <p className="text-[12px] leading-[17px] font-bold tracking-[0.05em] text-primary">HISTORIE</p>
          {events.length ? (
            <ol className="mt-[16px] flex flex-col gap-[14px]">
              {events.map((e, i) => (
                <li key={i} className="flex flex-col gap-[2px] border-b border-line pb-[12px] last:border-0">
                  <span className="text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-ink">{e.text}</span>
                  <span className="text-[13px] leading-[18px] font-medium text-muted">{`${weekdayShortDate(fromKey(e.date))}  ${e.time}`}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-[16px] text-[15px] leading-[21px] font-medium text-muted">Zatím se s příspěvkem nic nestalo. Historie začne odesláním ke schválení.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
