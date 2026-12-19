"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { NextIcon, PlusIcon, PrevIcon } from "@/components/icons";
import { IconButton, PrimaryButton } from "@/components/ui/Button";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StateLegend } from "@/components/ui/StateBadge";
import { MONTHS } from "@/lib/calendar";
import { NETWORK_LABEL, NETWORKS, type Network, type PlannedPost } from "@/lib/domain";
import { MonthGrid } from "./MonthGrid";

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
  renewNetwork,
}: {
  today: string;
  posts: PlannedPost[];
  renewNetwork?: Network;
}) {
  const [y, m, d] = todayKey.split("-").map(Number);
  const today = new Date(y, m - 1, d);
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [scale, setScale] = useState<Scale>("month");
  const [filter, setFilter] = useState<Network | "all">("all");
  const visiblePosts = filter === "all" ? posts : posts.filter((post) => post.network === filter);

  const shiftMonth = (delta: number) =>
    setCursor(({ year, month }) => {
      const d = new Date(year, month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  return (
    <>
      {/* Row 1: period, renewal banner, scale, new post (y 105–154 in the design) */}
      <div className="mt-[27px] flex h-[49px] items-center">
        <div className="flex w-[354px] shrink-0 items-center gap-[11px]">
          <h1 className="text-[32px] leading-[44px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
            {MONTHS[cursor.month]} {cursor.year}
          </h1>
          <IconButton label="Předchozí měsíc" onClick={() => shiftMonth(-1)}>
            <PrevIcon size={19} />
          </IconButton>
          <IconButton label="Další měsíc" onClick={() => shiftMonth(1)}>
            <NextIcon size={19} />
          </IconButton>
        </div>

        {renewNetwork && (
          <Link
            href="/nastaveni/site"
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
          <PrimaryButton href="/prispevky/novy" icon={<PlusIcon size={18} />} className="w-[186px]">
            Nový příspěvek
          </PrimaryButton>
        </div>
      </div>

      {/* Row 2: network filter and legend (y 174–213) */}
      <div className="mt-5 flex h-[39px] items-center justify-between">
        <div role="radiogroup" aria-label="Filtr sítí" className="flex items-center gap-[9px]">
          {(["all", ...NETWORKS] as const).map((value) => {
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

      <div className="mt-5">
        {scale === "month" ? (
          <MonthGrid
            year={cursor.year}
            month={cursor.month}
            today={today}
            posts={visiblePosts}
            onOpenWeek={() => setScale("week")}
          />
        ) : (
          <div className="flex h-[300px] items-center justify-center rounded-[18px] border border-dashed border-line text-[15px] font-semibold text-muted">
            Zobrazení „{SCALES.find((s) => s.value === scale)?.label}“ přijde ve fázi 2.
          </div>
        )}
      </div>
    </>
  );
}
