import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { ActionButton } from "@/components/approval/parts";
import { ArrowUpRightIcon, ChartIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import { demoPlanSummaries } from "@/lib/demo-results";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * Results of the filtered network under the week plan: "Výkon týdne" on Instagram
 * (Figma 6:1705, screen 03) and "Výsledky značky" on the others (12:1149, screens 50–52).
 * Owned by the results screens; the plan only places it.
 */
export function NetworkResultsSummary({ network }: { network: Network }) {
  const summary = demoPlanSummaries[network];

  if (summary.kind === "top") {
    const max = Math.max(...summary.bars);
    return (
      <Link
        href={summary.href}
        aria-label={`Detail výsledku: ${summary.title}`}
        className={clsx(
          "relative mt-7 block h-[118px] rounded-[18px] border border-line bg-paper transition-colors duration-200 hover:bg-hint/40",
          FOCUS,
        )}
      >
        <Image
          src={summary.image}
          alt=""
          width={112}
          height={84}
          className="absolute top-4 left-[17px] h-[84px] w-[112px] rounded-[12px] object-cover"
        />
        <span className="absolute top-[21px] left-[151px] text-[11px] leading-4 font-bold tracking-[0.07em] whitespace-nowrap text-primary">
          {summary.eyebrow}
        </span>
        <span className="absolute top-[44px] left-[151px] text-[22px] leading-[30px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
          {summary.title}
        </span>
        <span className="absolute top-[77px] left-[151px] text-[13px] leading-[18px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
          {summary.subtitle}
        </span>
        {summary.metrics.map((metric, i) => (
          <span key={metric.label} className="absolute top-[30px] whitespace-nowrap" style={{ left: [454, 624, 781][i] }}>
            <span className="block text-[13px] leading-[18px] font-medium tracking-[-0.004em] text-muted">{metric.label}</span>
            <span className="mt-[3px] block text-[25px] leading-[34px] font-bold tracking-[-0.025em] text-ink">{metric.value}</span>
          </span>
        ))}
        {/* "Míra uložení / 7 Reels": bars end at y 64 of a 70 px box */}
        <span className="absolute top-[24px] left-[943px] h-[70px] w-[157px]" aria-hidden>
          {summary.bars.map((height, i) => (
            <span
              key={i}
              className={clsx("absolute w-[13px] rounded-[4px]", i === summary.bars.length - 1 ? "bg-primary" : "bg-[var(--bar-reel)]")}
              style={{ left: i * 21, top: 64 - Math.round((height / max) * 60), height: Math.round((height / max) * 60) }}
            />
          ))}
        </span>
        <span className="absolute top-[36px] left-[1141px] flex h-11 w-[177px] items-center justify-center gap-[10px] rounded-[12px] bg-primary text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-on-primary">
          Detail výsledku
          <ArrowUpRightIcon size={18} />
        </span>
      </Link>
    );
  }

  return (
    <section aria-label={`Výsledky: ${NETWORK_LABEL[network]}`} className="relative mt-7 h-[118px] rounded-[18px] border border-line bg-paper">
      <NetworkBadge network={network} size={39} className="absolute top-[38px] left-[26px]" />
      <h2 className="absolute top-[23px] left-[85px] text-[21px] leading-[29px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
        {NETWORK_LABEL[network]}
      </h2>
      <p className="absolute top-[61px] left-[85px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-text">
        {summary.subtitle}
      </p>
      {summary.metrics.map((metric, i) => (
        <div key={metric.label} className="absolute top-[25px] whitespace-nowrap" style={{ left: [533, 812][i] }}>
          <p className="text-[14px] leading-[19px] font-medium tracking-[-0.004em] text-text">{metric.label}</p>
          <p className="mt-2 text-[24px] leading-[33px] font-bold tracking-[-0.025em] text-ink">{metric.value}</p>
        </div>
      ))}
      <ActionButton href={summary.href} tone="primary" icon={<ChartIcon />} className="absolute top-[35px] left-[1102px] h-[47px] w-[212px]">
        Výsledky značky
      </ActionButton>
    </section>
  );
}
