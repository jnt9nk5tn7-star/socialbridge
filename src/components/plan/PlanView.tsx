"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { NextIcon, PlusIcon, PrevIcon } from "@/components/icons";
import { IconButton, PrimaryButton } from "@/components/ui/Button";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StateLegend } from "@/components/ui/StateBadge";
import { MONTHS, addDays, fromKey, quarterOf, startOfWeek, weekTitle } from "@/lib/calendar";
import type { MonthTheme } from "@/lib/demo";
import { NETWORK_LABEL, NETWORKS, type Network, type PlannedPost } from "@/lib/domain";
import { DesktopOnly, PhoneOnly } from "@/components/layout/Responsive";
import { MobilePlan } from "./MobilePlan";
import { MonthGrid } from "./MonthGrid";
import type { PlanResultsSummary } from "@/lib/domain-results";
import { NetworkResultsSummary } from "./NetworkResultsSummary";
import { PostList } from "./PostList";
import { QuarterView } from "./QuarterView";
import { WeekGrid, WeeksInMonth } from "./WeekGrid";

type Scale = "week" | "month" | "quarter" | "list";

const SCALES: { value: Scale; label: string; width: number }[] = [
  { value: "week", label: "Týden", width: 96 },
  { value: "month", label: "Měsíc", width: 98 },
  { value: "quarter", label: "Kvartál", width: 108 },
  { value: "list", label: "Seznam", width: 119 },
];

// Filter button widths from "Sítě" in the design.
const FILTER_WIDTH: Record<Network | "all", number> = {
  all: 119,
  instagram: 124,
  facebook: 123,
  linkedin: 114,
  tiktok: 102,
};

/** `today` is the workspace date as YYYY-MM-DD, computed on the server. */
export function PlanView({
  today: todayKey,
  posts,
  themes,
  renewNetwork,
  resultSummaries = {},
  canCreate = true,
  networks = NETWORKS,
}: {
  today: string;
  posts: PlannedPost[];
  themes: MonthTheme[];
  renewNetwork?: Network;
  /** Results strip under the plan filtered to one network (owned by the results screens). */
  resultSummaries?: Partial<Record<Network, PlanResultsSummary>>;
  /** Approvers and analysts review and measure, they do not create posts. */
  canCreate?: boolean;
  /** Networks offered in the filter: the workspace's connected ones (and any that still have posts). */
  networks?: readonly Network[];
}) {
  const today = fromKey(todayKey);
  // Any day inside the shown period; each scale derives its own period from it.
  const [focus, setFocus] = useState(today);
  const [scale, setScale] = useState<Scale>("month");
  const [filter, setFilter] = useState<Network | "all">("all");
  const visiblePosts = filter === "all" ? posts : posts.filter((post) => post.network === filter);

  const monday = startOfWeek(focus);
  const period = periodOf(scale, focus);
  const isCurrent = period.key === periodOf(scale, today).key;

  const shift = (delta: number) =>
    setFocus((current) =>
      scale === "week" || scale === "list"
        ? addDays(startOfWeek(current), 7 * delta)
        : new Date(current.getFullYear(), current.getMonth() + (scale === "quarter" ? 3 : 1) * delta, 1),
    );

  return (
    <>
      <PhoneOnly>
        <MobilePlan today={todayKey} posts={posts} renewNetwork={renewNetwork} canCreate={canCreate} networks={networks} />
      </PhoneOnly>
      <DesktopOnly>
      {/* Row 1: period, renewal banner, scale, new post (y 105–154 in the design) */}
      <div className="mt-[27px] flex h-[49px] items-center">
        <div className="flex min-w-[354px] shrink-0 items-center gap-[11px] pr-6">
          <h1 className="text-[32px] leading-[44px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
            {period.title}
          </h1>
          <IconButton label={period.prevLabel} onClick={() => shift(-1)}>
            <PrevIcon size={19} />
          </IconButton>
          <IconButton label={period.nextLabel} onClick={() => shift(1)}>
            <NextIcon size={19} />
          </IconButton>
          {!isCurrent && (
            <button
              type="button"
              onClick={() => setFocus(today)}
              className="flex h-[37px] w-[70px] shrink-0 items-center justify-center rounded-[10px] border border-control-border bg-control text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-text transition-colors duration-200 hover:bg-hint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Dnes
            </button>
          )}
        </div>

        {renewNetwork && (
          <Link
            href={`/nastaveni/site/${renewNetwork}/obnovit`}
            className="flex h-10 items-center gap-[10px] rounded-[11px] bg-sand px-[14px] text-amber transition-[filter] duration-200 hover:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-primary"
          >
            <NetworkBadge network={renewNetwork} size={18} />
            <span className="text-[14px] leading-[19px] font-bold tracking-[-0.01em] whitespace-pre">
              {`${NETWORK_LABEL[renewNetwork]}  ·  Obnovit přístup`}
            </span>
            <span aria-hidden="true" className="text-[16px] leading-[22px] font-bold">
              →
            </span>
          </Link>
        )}

        <div className="ml-auto flex items-center gap-[17px]">
          <SegmentedControl label="Časové měřítko" options={SCALES} value={scale} onChange={setScale} />
          {canCreate && (
            <PrimaryButton href="/prispevky/novy" icon={<PlusIcon size={18} />} className="w-[186px]">
              Nový příspěvek
            </PrimaryButton>
          )}
        </div>
      </div>

      {/* Row 2: network filter and legend (y 174–213) */}
      <div className="mt-5 flex h-[39px] items-center justify-between">
        <div role="radiogroup" aria-label="Filtr sítí" className="flex items-center gap-[9px]">
          {(["all", ...NETWORKS.filter((n) => networks.includes(n))] as const).map((value) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setFilter(value)}
                style={{ width: FILTER_WIDTH[value] }}
                className={clsx(
                  "flex h-9 items-center justify-center gap-[7px] rounded-[10px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap text-filter-text transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary",
                  active ? "bg-hint" : "hover:bg-hint/50",
                )}
              >
                {value !== "all" && <NetworkBadge network={value} size={18} />}
                {value === "all" ? "Všechny sítě" : NETWORK_LABEL[value]}
              </button>
            );
          })}
        </div>
        <StateLegend />
      </div>

      {/* The week and quarter frames place the content 2 px lower than the month frame. */}
      <div className={scale === "week" || scale === "quarter" ? "mt-[22px]" : "mt-5"}>
        {scale === "month" ? (
          <MonthGrid
            year={focus.getFullYear()}
            month={focus.getMonth()}
            today={today}
            posts={visiblePosts}
            canCreate={canCreate}
            onOpenWeek={(date) => {
              setFocus(date);
              setScale("week");
            }}
          />
        ) : scale === "week" ? (
          <>
            <WeekGrid monday={monday} today={today} posts={visiblePosts} canCreate={canCreate} />
            <WeeksInMonth
              monday={monday}
              onSelectWeek={setFocus}
              onOpenMonth={(first) => {
                setFocus(first);
                setScale("month");
              }}
            />
            {filter !== "all" && resultSummaries[filter] && <NetworkResultsSummary summary={resultSummaries[filter]} />}
          </>
        ) : scale === "quarter" ? (
          <QuarterView
            year={focus.getFullYear()}
            quarter={quarterOf(focus)}
            today={today}
            posts={visiblePosts}
            themes={themes}
            onOpenMonth={(first) => {
              setFocus(first);
              setScale("month");
            }}
            onOpenWeek={(date) => {
              setFocus(date);
              setScale("week");
            }}
          />
        ) : (
          <PostList monday={monday} posts={visiblePosts} canCreate={canCreate} />
        )}
      </div>
      </DesktopOnly>
    </>
  );
}

function periodOf(scale: Scale, focus: Date) {
  const year = focus.getFullYear();
  // The list shows one week, as in "02 / Seznam příspěvků".
  if (scale === "week" || scale === "list") {
    const monday = startOfWeek(focus);
    return {
      key: `w${monday.getTime()}`,
      title: weekTitle(monday),
      prevLabel: "Předchozí týden",
      nextLabel: "Další týden",
    };
  }
  if (scale === "quarter") {
    const quarter = quarterOf(focus);
    return {
      key: `q${year}-${quarter}`,
      title: `${quarter + 1}. kvartál ${year}`,
      prevLabel: "Předchozí kvartál",
      nextLabel: "Další kvartál",
    };
  }
  return {
    key: `m${year}-${focus.getMonth()}`,
    title: `${MONTHS[focus.getMonth()]} ${year}`,
    prevLabel: "Předchozí měsíc",
    nextLabel: "Další měsíc",
  };
}
