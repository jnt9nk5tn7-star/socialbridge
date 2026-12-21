import { ArrowRightIcon, CalendarIcon, InfoIcon } from "@/components/icons";
import { DesktopOnly, PhoneOnly } from "@/components/layout/Responsive";
import { PostMediaView } from "@/components/post/PostMediaView";
import { StateBadge } from "@/components/ui/StateBadge";
import { fromKey, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type ReviewPost, type TeamActivity } from "@/lib/domain";
import { activityTime } from "./format";
import { ActionButton, Avatar } from "./parts";
import { reviewHref } from "./routes";

/** "dnes" for today, otherwise "St 16. 12.", as the queue writes dates. */
function queueDay(date: string, today: string) {
  return date === today ? "dnes" : weekdayShortDate(fromKey(date));
}

/**
 * "13 / Schvalování" (Figma 4:14): posts waiting for a decision or for confirmation that a
 * manual post went out, with the team's latest activity and a note on manual publishing.
 */
export function ApprovalQueue({ posts, activity, today }: { posts: ReviewPost[]; activity: TeamActivity[]; today: string }) {
  return (
    <>
      <PhoneOnly>
        <MobileQueue posts={posts} activity={activity} today={today} />
      </PhoneOnly>
      <DesktopOnly>
      <header className="relative mt-[29px] h-[72px]">
        <h1 className="text-[34px] leading-[46px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">Schvalování</h1>
        <p className="mt-[5px] pl-px text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">
          Příspěvky, které potřebují tvoje rozhodnutí nebo potvrzení publikace.
        </p>
        <ActionButton href="/plan" tone="outline" icon={<CalendarIcon />} className="absolute top-[4px] right-0 h-11 w-[175px]">
          Zobrazit plán
        </ActionButton>
      </header>

      <div className="mt-[33px] flex items-start gap-[21px]">
        <section aria-label="Fronta rozhodnutí" className="flex min-w-0 flex-1 flex-col gap-[15px]">
          {posts.map((post) => (
            <QueueRow key={`${post.id}-${post.network}`} post={post} today={today} />
          ))}
          {posts.length === 0 && (
            <div className="rounded-[18px] border border-line bg-paper px-[26px] py-[24px]">
              <p className="text-[20px] leading-[27px] font-bold tracking-[-0.025em] text-ink">Nic nečeká na rozhodnutí</p>
              <p className="mt-[6px] text-[15px] leading-[21px] font-medium text-muted">Příspěvky odeslané ke schválení a ručně vydávané sítě se objeví tady.</p>
            </div>
          )}
        </section>

        <div className="flex w-[444px] shrink-0 flex-col gap-[18px]">
          <section aria-labelledby="aktivita" className="rounded-[18px] border border-line bg-paper px-[26px] pt-[25px] pb-[10px]">
            <h2 id="aktivita" className="text-[23px] leading-[32px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
              Aktivita týmu
            </h2>
            {activity.length === 0 && <p className="mt-3 pb-4 text-[15px] leading-[21px] font-medium text-muted">Zatím žádná aktivita.</p>}
            <ol className="mt-[14px]">
              {activity.map((item, i) => (
                <li key={`${item.at}-${item.post}-${i}`} className="flex gap-[14px] border-t border-line py-[18px] first:border-t-0 first:pt-[10px]">
                  <Avatar member={item.who} tone="hint" className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[16px] leading-[22px] font-bold tracking-[-0.014em] text-ink">{item.text}</p>
                    <p className="mt-[6px] truncate text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-text">{item.post}</p>
                    <p className="mt-[8px] text-[13px] leading-[18px] font-medium tracking-[-0.004em] text-muted">
                      <time dateTime={item.at}>{activityTime(item.at, today)}</time>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <aside className="relative h-[131px] rounded-[18px] bg-lilac">
            <InfoIcon className="absolute top-[21px] left-[22px] text-purple" />
            <h2 className="absolute top-[19px] left-[56px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-purple">
              Ruční publikace
            </h2>
            <p className="absolute top-[52px] left-[56px] w-[351px] text-[15px] leading-[23px] font-medium tracking-[-0.014em] text-text">
              Připomínka sama o sobě nestačí. Člen týmu musí vydání potvrdit.
            </p>
          </aside>
        </div>
      </div>
      </DesktopOnly>
    </>
  );
}

const EMPTY_TITLE = "Nic nečeká na rozhodnutí";
const EMPTY_TEXT = "Příspěvky odeslané ke schválení a ručně vydávané sítě se objeví tady.";

/**
 * The queue on a phone: one card per post with the picture on top of the details and a full-width
 * next step, then the team's activity and the note on manual publishing.
 */
function MobileQueue({ posts, activity, today }: { posts: ReviewPost[]; activity: TeamActivity[]; today: string }) {
  return (
    <>
      <h1 className="text-[26px] leading-[34px] font-bold tracking-[-0.035em] text-ink">Schvalování</h1>
      <p className="mt-1 text-[14px] leading-[20px] font-medium text-muted">Příspěvky, které potřebují tvoje rozhodnutí nebo potvrzení publikace.</p>

      <section aria-label="Fronta rozhodnutí" className="mt-4 flex flex-col gap-3">
        {posts.map((post) => (
          <MobileQueueCard key={`${post.id}-${post.network}`} post={post} today={today} />
        ))}
        {posts.length === 0 && (
          <div className="rounded-[16px] border border-line bg-paper p-4">
            <p className="text-[17px] leading-[23px] font-bold tracking-[-0.02em] text-ink">{EMPTY_TITLE}</p>
            <p className="mt-1 text-[14px] leading-[20px] font-medium text-muted">{EMPTY_TEXT}</p>
          </div>
        )}
      </section>

      <section aria-labelledby="aktivita-mobil" className="mt-5 rounded-[16px] border border-line bg-paper px-4 pt-4 pb-1">
        <h2 id="aktivita-mobil" className="text-[18px] leading-[25px] font-bold tracking-[-0.02em] text-ink">
          Aktivita týmu
        </h2>
        {activity.length === 0 && <p className="mt-2 pb-3 text-[14px] leading-[20px] font-medium text-muted">Zatím žádná aktivita.</p>}
        <ol className="mt-2">
          {activity.map((item, i) => (
            <li key={`${item.at}-${item.post}-${i}`} className="flex gap-3 border-t border-line py-3 first:border-t-0">
              <Avatar member={item.who} tone="hint" className="shrink-0" />
              <div className="min-w-0">
                <p className="text-[14px] leading-[20px] font-bold tracking-[-0.01em] text-ink">{item.text}</p>
                <p className="mt-[2px] truncate text-[13px] leading-[18px] font-medium text-text">{item.post}</p>
                <p className="mt-[2px] text-[12px] leading-[17px] font-medium text-muted">
                  <time dateTime={item.at}>{activityTime(item.at, today)}</time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <aside className="mt-3 flex gap-3 rounded-[16px] bg-lilac p-4">
        <InfoIcon className="mt-px shrink-0 text-purple" />
        <div>
          <h2 className="text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-purple">Ruční publikace</h2>
          <p className="mt-1 text-[14px] leading-[20px] font-medium text-text">Připomínka sama o sobě nestačí. Člen týmu musí vydání potvrdit.</p>
        </div>
      </aside>
    </>
  );
}

function MobileQueueCard({ post, today }: { post: ReviewPost; today: string }) {
  const when = `${queueDay(post.date, today)} v ${post.time}`;
  const detail = post.manual
    ? "Připomínka byla odeslána"
    : post.decideBy
      ? `Rozhodnout ${queueDay(post.decideBy.date, today)} do ${post.decideBy.time}`
      : "Čeká na rozhodnutí";
  return (
    <article aria-label={post.title} className="rounded-[16px] border border-line bg-paper p-3 shadow-[var(--shadow-card)]">
      <div className="flex gap-3">
        <div className="h-[76px] w-[96px] shrink-0">
          <PostMediaView media={post.media} stars="cardThumb" sizes="96px" className="size-full rounded-[10px]" />
        </div>
        <div className="min-w-0 flex-1">
          <StateBadge state={post.manual ? "awaiting_confirmation" : "pending_approval"} />
          <h2 className="mt-[6px] line-clamp-2 text-[16px] leading-[21px] font-bold tracking-[-0.018em] text-ink">{post.title}</h2>
        </div>
      </div>
      <p className="mt-3 text-[13px] leading-[18px] font-medium text-text">
        {`${NETWORK_LABEL[post.network]} · ${POST_FORMAT_LABEL[post.format]} · ${when}`}
      </p>
      <p className="mt-[2px] text-[13px] leading-[18px] font-medium text-muted">{`${post.owner.name} · ${detail}`}</p>
      <ActionButton
        href={reviewHref(post.id)}
        tone={post.manual ? "outline" : "primary"}
        bold={!post.manual}
        raised={!post.manual}
        className="mt-3 h-11 w-full flex-row-reverse"
        icon={<ArrowRightIcon />}
      >
        {post.manual ? "Ověřit vydání" : "Zkontrolovat"}
      </ActionButton>
    </article>
  );
}

/** A post in the queue: picture, state, what and when, who and by when, and the next step. */
function QueueRow({ post, today }: { post: ReviewPost; today: string }) {
  const when = `${queueDay(post.date, today)} v ${post.time}`;
  const detail = post.manual
    ? "Připomínka byla odeslána"
    : post.decideBy
      ? `Rozhodnout ${queueDay(post.decideBy.date, today)} do ${post.decideBy.time}`
      : "Čeká na rozhodnutí";
  return (
    <article
      aria-label={post.title}
      className="relative h-[158px] rounded-[18px] border border-line bg-paper shadow-[var(--shadow-card)]"
    >
      <div className="absolute top-[14px] left-[14px] h-[128px] w-[172px]">
        <PostMediaView media={post.media} stars="cardThumb" sizes="172px" className="size-full rounded-[12px]" />
      </div>
      <div className="absolute top-[17px] left-[206px] flex">
        <StateBadge state={post.manual ? "awaiting_confirmation" : "pending_approval"} />
      </div>
      <h2 className="absolute top-[55px] left-[206px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
        {post.title}
      </h2>
      <p className="absolute top-[89px] left-[206px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-text">
        {`${NETWORK_LABEL[post.network]}  ·  ${POST_FORMAT_LABEL[post.format]}  ·  ${when}`}
      </p>
      <p className="absolute top-[115px] left-[206px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
        {`${post.owner.name}   /   ${detail}`}
      </p>
      <ActionButton
        href={reviewHref(post.id)}
        tone={post.manual ? "outline" : "primary"}
        bold={!post.manual}
        raised={!post.manual}
        className="absolute top-[56px] right-[24px] h-11 w-[195px] flex-row-reverse"
        icon={<ArrowRightIcon />}
      >
        {post.manual ? "Ověřit vydání" : "Zkontrolovat"}
      </ActionButton>
    </article>
  );
}
