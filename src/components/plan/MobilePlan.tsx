"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { NextIcon, PlusIcon, PrevIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { MONTHS, WEEKDAYS_SHORT, addDays, fromKey, monthWeeks, startOfWeek, toKey, weekTitle, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, NETWORKS, POST_FORMAT_LABEL, POST_STATE_LABEL, type Network, type PlannedPost } from "@/lib/domain";
import { STATE_DOT } from "./PostCard";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type Scale = "week" | "month";

/**
 * The plan on a phone: a week as an agenda (every day with its posts and a free slot), or a month
 * as a small calendar with a dot per post and the chosen day's posts under it. Same data and
 * filters as the desktop calendar; quarter and list views stay on wider screens.
 */
export function MobilePlan({
  today: todayKey,
  posts,
  renewNetwork,
  canCreate,
  networks,
}: {
  today: string;
  posts: PlannedPost[];
  renewNetwork?: Network;
  canCreate: boolean;
  networks: readonly Network[];
}) {
  const today = fromKey(todayKey);
  const [scale, setScale] = useState<Scale>("week");
  const [focus, setFocus] = useState(today);
  const [selected, setSelected] = useState(todayKey);
  const [filter, setFilter] = useState<Network | "all">("all");
  const visible = (filter === "all" ? posts : posts.filter((p) => p.network === filter))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const monday = startOfWeek(focus);
  const title = scale === "week" ? weekTitle(monday) : `${MONTHS[focus.getMonth()]} ${focus.getFullYear()}`;
  const isCurrent =
    scale === "week"
      ? toKey(monday) === toKey(startOfWeek(today))
      : focus.getFullYear() === today.getFullYear() && focus.getMonth() === today.getMonth();

  const shift = (delta: number) => {
    const next = scale === "week" ? addDays(monday, 7 * delta) : new Date(focus.getFullYear(), focus.getMonth() + delta, 1);
    setFocus(next);
    if (scale === "month") setSelected(toKey(next));
  };
  const goToday = () => {
    setFocus(today);
    setSelected(todayKey);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[26px] leading-[34px] font-bold tracking-[-0.035em] text-ink">Plán</h1>
        {canCreate && (
          <Link
            href="/prispevky/novy"
            className={clsx(
              "flex h-10 items-center gap-[6px] rounded-[11px] bg-primary px-[14px] text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-on-primary shadow-[var(--shadow-button)] transition-[filter] duration-200 hover:brightness-[1.06]",
              FOCUS,
            )}
          >
            <PlusIcon size={16} />
            Nový příspěvek
          </Link>
        )}
      </div>

      {renewNetwork && (
        <Link
          href={`/nastaveni/site/${renewNetwork}/obnovit`}
          className={clsx("mt-3 flex h-11 items-center gap-[10px] rounded-[11px] bg-sand px-3 text-amber", FOCUS)}
        >
          <NetworkBadge network={renewNetwork} size={18} />
          <span className="flex-1 truncate text-[14px] leading-[19px] font-bold tracking-[-0.01em]">
            {NETWORK_LABEL[renewNetwork]} · Obnovit přístup
          </span>
          <span aria-hidden="true" className="text-[16px] font-bold">
            →
          </span>
        </Link>
      )}

      <div role="radiogroup" aria-label="Časové měřítko" className="mt-4 grid h-10 grid-cols-2 gap-[3px] rounded-[12px] bg-segment p-1">
        {(
          [
            ["week", "Týden"],
            ["month", "Měsíc"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={scale === value}
            onClick={() => setScale(value)}
            className={clsx(
              "rounded-[9px] text-[14px] leading-[19px] tracking-[-0.01em] transition-colors duration-200",
              scale === value ? "bg-segment-active font-bold text-on-hint" : "font-semibold text-segment-text",
              FOCUS,
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-[18px] leading-[25px] font-bold tracking-[-0.02em] text-ink">{title}</h2>
        {!isCurrent && (
          <button
            type="button"
            onClick={goToday}
            className={clsx("h-9 rounded-[10px] border border-control-border bg-control px-3 text-[13px] font-bold text-text", FOCUS)}
          >
            Dnes
          </button>
        )}
        <RoundButton label={scale === "week" ? "Předchozí týden" : "Předchozí měsíc"} onClick={() => shift(-1)}>
          <PrevIcon size={18} />
        </RoundButton>
        <RoundButton label={scale === "week" ? "Další týden" : "Další měsíc"} onClick={() => shift(1)}>
          <NextIcon size={18} />
        </RoundButton>
      </div>

      <div role="radiogroup" aria-label="Filtr sítí" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {(["all", ...NETWORKS.filter((n) => networks.includes(n))] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={filter === value}
            onClick={() => setFilter(value)}
            className={clsx(
              "flex h-9 shrink-0 items-center gap-[6px] rounded-[10px] border px-3 text-[13px] leading-[18px] font-semibold whitespace-nowrap text-filter-text transition-colors duration-200",
              filter === value ? "border-transparent bg-hint" : "border-line bg-paper",
              FOCUS,
            )}
          >
            {value !== "all" && <NetworkBadge network={value} size={16} />}
            {value === "all" ? "Všechny sítě" : NETWORK_LABEL[value]}
          </button>
        ))}
      </div>

      {scale === "week" ? (
        <WeekAgenda monday={monday} todayKey={todayKey} posts={visible} canCreate={canCreate} />
      ) : (
        <MonthPicker
          year={focus.getFullYear()}
          month={focus.getMonth()}
          todayKey={todayKey}
          selected={selected}
          onSelect={(key) => {
            // A leading or trailing day of the next or previous month opens that month.
            setSelected(key);
            const date = fromKey(key);
            if (date.getMonth() !== focus.getMonth() || date.getFullYear() !== focus.getFullYear()) setFocus(date);
          }}
          posts={visible}
          canCreate={canCreate}
        />
      )}
    </>
  );
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={clsx("flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-paper text-ink", FOCUS)}
    >
      {children}
    </button>
  );
}

/** Seven days, Monday first; each with its posts or a free slot. */
function WeekAgenda({ monday, todayKey, posts, canCreate }: { monday: Date; todayKey: string; posts: PlannedPost[]; canCreate: boolean }) {
  return (
    <ol className="mt-4 flex flex-col gap-4">
      {Array.from({ length: 7 }, (_, i) => {
        const date = addDays(monday, i);
        const key = toKey(date);
        return (
          <li key={key}>
            <DayPosts dateKey={key} todayKey={todayKey} posts={posts.filter((p) => p.date === key)} canCreate={canCreate} />
          </li>
        );
      })}
    </ol>
  );
}

function DayPosts({ dateKey, todayKey, posts, canCreate }: { dateKey: string; todayKey: string; posts: PlannedPost[]; canCreate: boolean }) {
  const date = fromKey(dateKey);
  const isToday = dateKey === todayKey;
  const past = dateKey < todayKey;
  return (
    <section aria-label={weekdayShortDate(date)}>
      <h3 className="mb-2 flex items-center gap-2 text-[13px] leading-[18px] font-bold tracking-[-0.004em] text-muted">
        <span className={clsx(isToday && "text-primary")}>{weekdayShortDate(date)}</span>
        {isToday && <span className="rounded-[6px] bg-hint px-[6px] py-px text-[11px] text-primary">Dnes</span>}
      </h3>
      <div className="flex flex-col gap-2">
        {posts.map((post) => (
          <MobilePostRow key={post.id} post={post} />
        ))}
        {posts.length === 0 &&
          (canCreate && !past ? (
            <Link
              href={`/prispevky/novy?datum=${dateKey}`}
              className={clsx(
                "flex h-11 items-center justify-center gap-[6px] rounded-[11px] border border-dashed border-[var(--slot-border)] bg-[var(--slot-bg)] text-[13px] font-bold text-[var(--slot-text)]",
                FOCUS,
              )}
            >
              <span aria-hidden="true" className="text-[17px] font-semibold">
                +
              </span>
              Přidat příspěvek
            </Link>
          ) : (
            <p className="flex h-11 items-center rounded-[11px] bg-well px-3 text-[13px] font-medium text-muted">Bez příspěvků</p>
          ))}
      </div>
    </section>
  );
}

/** A post on a phone: picture, title, then network, time, format and state. */
export function MobilePostRow({ post }: { post: PlannedPost }) {
  return (
    <Link
      href={`/prispevky/${post.id}`}
      className={clsx(
        "flex min-h-[64px] items-center gap-3 rounded-[14px] border border-line bg-paper p-2 pr-3 shadow-[var(--shadow-card)] transition-colors duration-200 active:bg-hint",
        FOCUS,
      )}
    >
      {post.image ? (
        <Image src={post.image} alt="" width={48} height={48} className="size-12 shrink-0 rounded-[9px] object-cover" />
      ) : (
        <span aria-hidden="true" className="size-12 shrink-0 rounded-[9px] bg-well" />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="truncate text-[15px] leading-[20px] font-bold tracking-[-0.014em] text-ink">{post.title}</span>
        <span className="flex min-w-0 items-center gap-[6px] text-[12.5px] leading-[17px] font-semibold text-text">
          <NetworkBadge network={post.network} size={15} />
          <span className="shrink-0">{post.time}</span>
          <span className="truncate text-muted">· {POST_FORMAT_LABEL[post.format]}</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-[5px] text-[12px] leading-[16px] font-semibold text-muted">
        <span className="size-[7px] rounded-full" style={{ background: STATE_DOT[post.state] }} />
        {POST_STATE_LABEL[post.state]}
      </span>
    </Link>
  );
}

/** Month as a 7-column grid with a dot per post (up to three); the chosen day's posts below. */
function MonthPicker({
  year,
  month,
  todayKey,
  selected,
  onSelect,
  posts,
  canCreate,
}: {
  year: number;
  month: number;
  todayKey: string;
  selected: string;
  onSelect: (key: string) => void;
  posts: PlannedPost[];
  canCreate: boolean;
}) {
  const weeks = monthWeeks(year, month);
  const byDay = new Map<string, PlannedPost[]>();
  for (const post of posts) byDay.set(post.date, [...(byDay.get(post.date) ?? []), post]);
  const inMonth = (key: string) => key.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`);
  const shown = inMonth(selected) ? selected : (inMonth(todayKey) ? todayKey : toKey(new Date(year, month, 1)));

  return (
    <>
      <div className="mt-4 rounded-[16px] border border-line bg-paper p-2">
        <div className="grid grid-cols-7 pb-1" aria-hidden="true">
          {WEEKDAYS_SHORT.map((day) => (
            <span key={day} className="text-center text-[11px] leading-6 font-semibold text-muted">
              {day}
            </span>
          ))}
        </div>
        <div role="grid" aria-label={`${MONTHS[month]} ${year}`} className="grid grid-cols-7 gap-y-1">
          {weeks.flat().map((cell) => {
            const dayPosts = byDay.get(cell.key) ?? [];
            const active = cell.key === shown;
            return (
              <button
                key={cell.key}
                type="button"
                role="gridcell"
                aria-selected={active}
                aria-label={`${weekdayShortDate(cell.date)}, ${dayPosts.length ? `${dayPosts.length} příspěvků` : "bez příspěvků"}`}
                onClick={() => onSelect(cell.key)}
                className={clsx(
                  "mx-auto flex h-12 w-full max-w-[52px] flex-col items-center justify-center gap-1 rounded-[10px] transition-colors duration-200",
                  active ? "bg-hint" : "active:bg-hint/60",
                  !cell.inMonth && "opacity-40",
                  FOCUS,
                )}
              >
                <span
                  className={clsx(
                    "flex size-6 items-center justify-center rounded-full text-[14px] leading-[19px] font-bold",
                    cell.key === todayKey ? "bg-primary text-on-primary" : active ? "text-on-hint" : "text-ink",
                  )}
                >
                  {cell.day}
                </span>
                <span className="flex h-[6px] gap-[3px]">
                  {dayPosts.slice(0, 3).map((post) => (
                    <span key={post.id} className="size-[6px] rounded-full" style={{ background: STATE_DOT[post.state] }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <DayPosts dateKey={shown} todayKey={todayKey} posts={byDay.get(shown) ?? []} canCreate={canCreate} />
      </div>
    </>
  );
}
