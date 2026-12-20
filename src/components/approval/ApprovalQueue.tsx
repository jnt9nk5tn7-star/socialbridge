import { ArrowRightIcon, CalendarIcon, InfoIcon } from "@/components/icons";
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
        <section aria-label="Fronta rozhodnutí" className="flex w-[879px] shrink-0 flex-col gap-[15px]">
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
          <section aria-labelledby="aktivita" className="relative h-[539px] rounded-[18px] border border-line bg-paper">
            <h2 id="aktivita" className="absolute top-[25px] left-[26px] text-[23px] leading-[32px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
              Aktivita týmu
            </h2>
            <ol>
              {activity.map((item, i) => {
                const top = 93 + i * 141;
                return (
                  <li key={`${item.at}-${item.post}-${i}`}>
                    {i > 0 && <span aria-hidden="true" className="absolute left-[26px] h-px w-[390px] bg-line" style={{ top: top - 30 }} />}
                    <Avatar member={item.who} tone="hint" className="absolute left-[26px]" style={{ top }} />
                    <p
                      className="absolute left-[76px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
                      style={{ top }}
                    >
                      {item.text}
                    </p>
                    <p
                      className="absolute left-[76px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-nowrap text-text"
                      style={{ top: top + 31 }}
                    >
                      {item.post}
                    </p>
                    <p
                      className="absolute left-[76px] text-[13px] leading-[18px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted"
                      style={{ top: top + 63 }}
                    >
                      <time dateTime={item.at}>{activityTime(item.at, today)}</time>
                    </p>
                  </li>
                );
              })}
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
    </>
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
        className="absolute top-[56px] left-[660px] h-11 w-[195px] flex-row-reverse"
        icon={<ArrowRightIcon />}
      >
        {post.manual ? "Ověřit vydání" : "Zkontrolovat"}
      </ActionButton>
    </article>
  );
}
