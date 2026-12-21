import clsx from "clsx";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate, weekdayShortDate } from "@/lib/calendar";
import type { EditorPost, PostEvent, PostPublication } from "@/lib/data/editor";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostFormat } from "@/lib/domain";
import { variantsCount } from "../routes";
import { LIVE, liveSteps } from "./shared";
import { buttonClass, Card, Eyebrow, FlowPage, FOCUS, LiveHeader, LiveStepper, ROW } from "./ui";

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
  canEdit = true,
}: {
  post: EditorPost;
  author: string;
  approver: string;
  publications: PostPublication[];
  events: PostEvent[];
  /** Approvers and analysts follow the post, they do not edit it. */
  canEdit?: boolean;
  title?: string;
}) {
  const first = post.variants[0];
  const active = POST_STAGE[post.state] ?? 0;
  const editable = canEdit && (post.state === "draft" || post.state === "changes_requested");
  return (
    <FlowPage>
      <LiveHeader
        backHref={editable ? LIVE.brief(post.id) : "/plan"}
        backLabel={editable ? "Zpět na zadání" : "Zpět do plánu"}
        title={title}
        subtitle={`${post.title}  ·  ${post.date ? longDate(fromKey(post.date)) : "Bez termínu"}`}
        actions={
          <>
            {editable && (
              <Link href={LIVE.brief(post.id)} className={buttonClass("primary")}>
                Pokračovat v úpravách
              </Link>
            )}
            {post.state === "published" && (
              <Link href="/vysledky" className={buttonClass("secondary")}>
                Výsledky
              </Link>
            )}
            <Link href="/plan" className={buttonClass("secondary")}>
              Zobrazit v plánu
            </Link>
          </>
        }
      />
      <LiveStepper
        steps={liveSteps({ id: post.id, author, content: variantsCount(post.variants.length), date: post.date, approver, firstVariant: first && { network: first.network, id: first.id } })}
        active={active}
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start">
        <Card label="Vydání podle sítí" className="min-w-0 flex-[3]">
          <Eyebrow>Vydání podle sítí</Eyebrow>
          {post.variants.length === 0 && <p className="mt-2 text-[13px] font-medium text-muted">Příspěvek zatím nemá žádnou síť.</p>}
          <ul className="mt-2 flex flex-col gap-2">
            {post.variants.map((v) => {
              const pub = publications.find((p) => p.variantId === v.id);
              const status = pub ? PUBLICATION_TEXT[pub.status] ?? { text: pub.status, tone: "bg-well text-text" } : { text: post.state === "published" ? "Vydáno" : "Zatím nenaplánováno", tone: "bg-paper text-muted" };
              return (
                <li key={v.id} className={clsx(ROW, "flex-wrap")}>
                  <NetworkBadge network={v.network} size={24} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[14px] leading-[19px] font-bold text-ink">{v.account.name}</span>
                    <span className="truncate text-[12px] leading-[17px] font-medium text-muted">
                      {`${NETWORK_LABEL[v.network]}  ·  ${POST_FORMAT_LABEL[v.format as PostFormat] ?? v.format}  ·  ${
                        pub ? `${weekdayShortDate(fromKey(pub.date))} ${pub.time}` : post.date ? `${weekdayShortDate(fromKey(post.date))} ${v.time}` : "bez data"
                      }`}
                    </span>
                  </span>
                  {pub?.permalink && (
                    <a href={pub.permalink} target="_blank" rel="noreferrer" className={clsx("rounded-[6px] text-[12px] font-bold text-primary hover:underline", FOCUS)}>
                      Otevřít na síti ↗
                    </a>
                  )}
                  <span className={clsx("flex h-6 items-center rounded-[7px] px-2 text-[11px] leading-[15px] font-bold whitespace-nowrap", status.tone)}>{status.text}</span>
                  {pub?.error && <p className="w-full pl-9 text-[12px] leading-[17px] font-medium text-primary">{pub.error}</p>}
                </li>
              );
            })}
          </ul>
          {post.state === "published" && (
            <p className="mt-3 text-[12px] leading-[18px] font-medium text-muted">Výsledky se stahují ze sítí průběžně. Souhrn po 72 hodinách najdeš ve Výsledcích.</p>
          )}
        </Card>

        <Card label="Historie" className="min-w-0 flex-[2]">
          <Eyebrow>Historie</Eyebrow>
          {events.length ? (
            <ol className="mt-2 flex flex-col">
              {events.map((e, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 border-b border-line py-2 last:border-0">
                  <span className="text-[13px] leading-[18px] font-bold text-ink">{e.text}</span>
                  <span className="shrink-0 text-[12px] leading-[17px] font-medium text-muted">{`${weekdayShortDate(fromKey(e.date))}  ${e.time}`}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-[13px] leading-[19px] font-medium text-muted">Zatím se s příspěvkem nic nestalo. Historie začne odesláním ke schválení.</p>
          )}
        </Card>
      </div>
    </FlowPage>
  );
}
