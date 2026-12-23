import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { NETWORK_LABEL, POST_STATE_LABEL, POST_STATE_SHORT_LABEL, type PlannedPost, type PostState } from "@/lib/domain";

const CARD_BG: Record<PostState, string> = {
  published: "var(--card-published)",
  scheduled: "var(--card-scheduled)",
  pending_approval: "var(--card-pending)",
  draft: "var(--card-draft)",
  changes_requested: "var(--card-changes)",
  awaiting_confirmation: "var(--card-confirm)",
  failed: "var(--card-changes)",
};

export const STATE_DOT: Record<PostState, string> = {
  published: "var(--state-published-dot)",
  scheduled: "var(--state-scheduled-dot)",
  pending_approval: "var(--state-pending-dot)",
  draft: "var(--state-draft-dot)",
  changes_requested: "var(--state-changes-fg)",
  awaiting_confirmation: "var(--state-confirm-fg)",
  failed: "var(--state-changes-fg)",
};

/**
 * A post in the month grid: 177 × 42 card tinted by state, 35 px photo,
 * title, then network, time and state.
 */
export function MonthPostCard({ post }: { post: PlannedPost }) {
  return (
    <Link
      href={`/prispevky/${post.id}`}
      aria-label={`${post.title}, ${NETWORK_LABEL[post.network]}, ${post.time}, ${POST_STATE_LABEL[post.state]}`}
      className={clsx(
        "flex h-[42px] w-full min-w-0 shrink-0 items-center gap-[6px] rounded-[8px] px-[5px]",
        "transition-[filter] duration-200 hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-primary",
      )}
      style={{ background: CARD_BG[post.state] }}
    >
      {/* A text post or one without media yet has no picture: an empty tile keeps the row aligned. */}
      {post.image ? (
        <Image src={post.image} alt="" width={35} height={35} className="size-[35px] shrink-0 rounded-[6px] object-cover" />
      ) : (
        <span aria-hidden="true" className="size-[35px] shrink-0 rounded-[6px] bg-well" />
      )}
      <span className="flex h-[38px] min-w-0 flex-1 flex-col justify-center gap-px">
        <span className="truncate text-[12.5px] leading-[17px] font-bold tracking-[-0.005em] text-ink">{post.title}</span>
        <span className="flex h-[15px] items-center gap-[5px]">
          <NetworkBadge network={post.network} size={13} />
          <span className="text-[11.5px] leading-[16px] font-semibold tracking-[-0.005em] text-text">{post.time}</span>
          <span className="size-[5px] shrink-0 rounded-[2.5px]" style={{ background: STATE_DOT[post.state] }} />
          <span className="text-[10.8px] leading-[15px] font-semibold tracking-[-0.005em] whitespace-nowrap text-muted">
            {POST_STATE_SHORT_LABEL[post.state]}
          </span>
        </span>
      </span>
    </Link>
  );
}

/** "Volný termín": dashed slot on the next free day, opens a new post for that date. */
export function AddPostSlot({ date }: { date: string }) {
  return (
    <Link
      href={`/prispevky/novy?datum=${date}`}
      className={clsx(
        "flex h-[44px] w-full shrink-0 items-center justify-center gap-[7px] rounded-[9px] border border-dashed",
        "border-[var(--slot-border)] bg-[var(--slot-bg)] whitespace-nowrap text-[var(--slot-text)]",
        "transition-[filter] duration-200 hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-primary",
      )}
    >
      <span aria-hidden="true" className="text-[18px] leading-[25px] font-semibold tracking-[-0.023em]">
        +
      </span>
      <span className="text-[12.5px] leading-[17px] font-bold tracking-[-0.005em]">Přidat příspěvek</span>
    </Link>
  );
}
