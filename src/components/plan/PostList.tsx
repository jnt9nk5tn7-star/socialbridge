import Image from "next/image";
import Link from "next/link";
import { NextIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { StateBadge } from "@/components/ui/StateBadge";
import { WEEKDAYS_SHORT, addDays, fromKey, toKey } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PlannedPost } from "@/lib/domain";

/**
 * "Obsah podle data" from "02 / Seznam příspěvků" (Figma 4:3): the week's posts in date order.
 * 1344 px card, 49 px header, 53 px rows separated by a line inset 19 px on both sides.
 * Columns start at 22 (Termín), 253 (Příspěvek), 652 (Síť), 873 (Formát) and 1054 px (Stav).
 */
const COLUMNS = "grid grid-cols-[231fr_399fr_221fr_181fr_250fr_17px] pr-[27px] pl-[22px]";

export function PostList({ monday, posts, canCreate = true }: { monday: Date; posts: PlannedPost[]; canCreate?: boolean }) {
  const from = toKey(monday);
  const to = toKey(addDays(monday, 6));
  const rows = posts
    .filter((post) => post.date >= from && post.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  return (
    <div role="table" aria-label="Příspěvky v týdnu" className="min-h-[693px] overflow-hidden rounded-[18px] border border-line bg-paper">
      <div role="rowgroup">
        <div
          role="row"
          className={`${COLUMNS} h-[49px] items-start pt-[15px] text-[13px] leading-[18px] font-semibold tracking-[-0.004em] text-muted`}
        >
          {["Termín", "Příspěvek", "Síť", "Formát", "Stav"].map((name) => (
            <span key={name} role="columnheader">
              {name}
            </span>
          ))}
          <span role="columnheader" className="sr-only">
            Otevřít
          </span>
        </div>
      </div>

      <div role="rowgroup">
        {rows.map((post) => (
          <PostRow key={post.id} post={post} />
        ))}
        {rows.length === 0 && (
          <div role="row" className="relative mx-[19px] flex h-[53px] items-center border-t border-line pl-[3px]">
            <span role="cell" className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] text-text">
              V tomto týdnu zatím nic není.{" "}
              {canCreate && (
                <Link href="/prispevky/novy" className="font-bold text-primary hover:underline">
                  Přidat příspěvek
                </Link>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function PostRow({ post }: { post: PlannedPost }) {
  const date = fromKey(post.date);
  const weekday = WEEKDAYS_SHORT[(date.getDay() + 6) % 7];
  return (
    <Link
      role="row"
      href={`/prispevky/${post.id}`}
      className={`${COLUMNS} group relative h-[53px] items-center transition-colors duration-200 hover:bg-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary`}
    >
      <span aria-hidden="true" className="absolute top-0 right-[17px] left-[19px] h-px bg-line" />
      <span role="cell" className="text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-pre text-ink">
        {`${weekday}  ${date.getDate()}. ${date.getMonth() + 1}.   ·   ${post.time}`}
      </span>
      <span role="cell" className="flex min-w-0 items-center gap-[14px]">
        {post.image ? (
          <Image src={post.image} alt="" width={47} height={35} className="h-[35px] w-[47px] shrink-0 rounded-[7px] object-cover" />
        ) : (
          <span aria-hidden="true" className="h-[35px] w-[47px] shrink-0 rounded-[7px] bg-well" />
        )}
        <span className="truncate text-[15px] leading-[21px] font-bold tracking-[-0.014em] text-ink">{post.title}</span>
      </span>
      <span role="cell" className="flex items-center gap-[10px]">
        <NetworkBadge network={post.network} size={21} />
        <span className="text-[14px] leading-[19px] font-semibold tracking-[-0.004em] text-ink">
          {NETWORK_LABEL[post.network]}
        </span>
      </span>
      <span role="cell" className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] text-text">
        {POST_FORMAT_LABEL[post.format]}
      </span>
      <span role="cell">
        <StateBadge state={post.state} />
      </span>
      <span role="cell" className="text-muted transition-transform duration-200 group-hover:translate-x-0.5">
        <NextIcon size={17} />
      </span>
    </Link>
  );
}
