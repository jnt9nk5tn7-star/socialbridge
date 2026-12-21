import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { ActionButton } from "@/components/approval/parts";
import { NEW_POST } from "@/components/editor/routes";
import {
  ArrowUpRightIcon,
  ChartIcon,
  CompareIcon,
  FileIcon,
  InfoIcon,
  LayersIcon,
  NextIcon,
  PlusIcon,
} from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { NETWORK_LABEL } from "@/lib/domain";
import type { ChartMetric, MetricTile, NetworkResults } from "@/lib/domain-results";
import { BarChart, Card, ChartLegend, DeltaChip, FOCUS, PeriodSwitch } from "./parts";
import { BRAND_RESULTS, RESULTS, RESULTS_COMPARE, RESULTS_METHOD, RESULTS_REPORT, withPeriod } from "./routes";

/**
 * "19 / Výsledky" (Figma 4:20) with its states: "20 / Vývoj uložení" (4:21) charts the saves,
 * "28 / Posledních 7 dní" (4:29) and "43 / Uložení za sedm dní" (9:575) the last seven days.
 */
export function NetworkResultsView({ results, metric }: { results: NetworkResults; metric: ChartMetric }) {
  const { period } = results;
  const chart = results.charts[metric];
  const metricQuery: Record<string, string> = metric === "ulozeni" ? { metrika: "ulozeni" } : {};

  return (
    <div className="relative h-[847px]">
      {/* Title and "Výběr dat": y 100 and 155 */}
      <h1 className="absolute top-[22px] left-0 text-[34px] leading-[46px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
        Výsledky
      </h1>
      <p className="absolute top-[77px] left-px flex h-[27px] items-center gap-[10px]">
        <NetworkBadge network={results.network} size={20} />
        <span className="text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">
          {`${NETWORK_LABEL[results.network]}   /   ${results.range}    ·    ${results.coverage}`}
        </span>
      </p>

      {/* Actions: y 108 */}
      <div className="absolute top-[30px] right-0 flex gap-[15px]">
        <ActionButton
          href={withPeriod(BRAND_RESULTS, period)}
          tone="outline"
          icon={<LayersIcon />}
          className="mr-[5px] h-[45px] w-[180px]"
        >
          Všechny sítě
        </ActionButton>
        <PeriodSwitch
          period={period}
          hrefs={{ "7": withPeriod(RESULTS, "7", metricQuery), "28": withPeriod(RESULTS, "28", metricQuery) }}
        />
        <ActionButton
          href={withPeriod(RESULTS_REPORT, period)}
          tone="primary"
          bold
          raised
          icon={<FileIcon size={18} />}
          className="h-[45px] w-[195px]"
        >
          Náhled reportu
        </ActionButton>
      </div>

      {/* "Metriky": y 203 */}
      <div className="absolute top-[125px] left-0 flex gap-4">
        {results.metrics.map((tile) => (
          <MetricCard
            key={tile.label}
            tile={tile}
            active={tile.chart === metric}
            href={
              tile.chart
                ? withPeriod(RESULTS, period, tile.chart === "ulozeni" ? { metrika: "ulozeni" } : {})
                : RESULTS_METHOD
            }
          />
        ))}
      </div>

      {/* "Srovnání období": y 330 */}
      <Card shadow className="absolute top-[252px] left-0 h-[287px] w-[879px]" aria-labelledby="graf">
        <h2
          id="graf"
          className="absolute top-[17px] left-[22px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
        >
          {chart.title}
        </h2>
        <ChartLegend className="absolute top-[20px] left-[539px]" />
        <BarChart
          chart={chart}
          width={827}
          barWidth={period === "28" ? 41 : 26.3}
          className="absolute top-[70px] left-[23px]"
        />
      </Card>

      {/* "Tip z dat": x 943 */}
      <Card radius={18} className="absolute top-[252px] right-0 h-[287px] w-[449px]" aria-labelledby="tip">
        <p className="absolute top-[19px] left-[22px] text-[12px] leading-[17px] font-bold tracking-[0.07em] whitespace-nowrap text-primary">
          TIP DO PLÁNU
        </p>
        <h2
          id="tip"
          className="absolute top-[55px] left-[22px] text-[24px] leading-[33px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
        >
          {results.tip.title}
        </h2>
        <p className="absolute top-[103px] left-[22px] w-[386px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] text-text">
          {results.tip.text}
        </p>
        <ActionButton
          href={NEW_POST}
          tone="primary"
          icon={<PlusIcon />}
          className="absolute top-[213px] left-[22px] h-[47px] w-[254px]"
        >
          Připravit další variantu
        </ActionButton>
        <ActionButton
          href={results.tip.href}
          tone="outline-accent"
          icon={<ArrowUpRightIcon size={18} />}
          className="absolute top-[213px] left-[293px] h-[47px] w-[130px]"
        >
          Detail
        </ActionButton>
      </Card>

      {/* "Vybrané Reels": y 632 */}
      <Card shadow className="absolute top-[554px] left-0 h-[293px] w-[1344px]" aria-labelledby="reels">
        <h2
          id="reels"
          className="absolute top-[19px] left-[23px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
        >
          Vybrané Reels
        </h2>
        <p className="absolute top-[25px] left-[256px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
          Podle míry uložení za prvních 72 hodin
        </p>
        <ActionButton
          href={RESULTS_COMPARE}
          tone="hint"
          icon={<CompareIcon />}
          className="absolute top-[13px] left-[1174px] h-[37px] w-[145px] rounded-[9px]"
        >
          Porovnat
        </ActionButton>
        <table className="absolute top-[67px] left-[-1px] w-[1344px] border-collapse text-left">
          <thead>
            <tr className="h-[28px] align-top text-[13px] leading-[18px] font-semibold tracking-[-0.004em] text-muted">
              <th className="w-[449px] pl-[24px] font-semibold">Příspěvek</th>
              <th className="w-[235px] pl-px font-semibold">Vydáno</th>
              <th className="w-[185px] pl-px font-semibold">Dosah</th>
              <th className="w-[185px] pl-px font-semibold">Uložení</th>
              <th className="pl-px font-semibold">Míra uložení</th>
            </tr>
          </thead>
          <tbody>
            {results.top.map((post) => (
              <tr key={post.id} className="group relative h-16 text-[15px] leading-[21px] tracking-[-0.014em]">
                <td className="relative pl-[24px]">
                  <span className="absolute top-0 right-0 left-[23px] h-px bg-line" />
                  <Link href={post.href} className={clsx("flex items-center gap-[15px] rounded-[9px]", FOCUS)}>
                    <Image src={post.image} alt="" width={60} height={44} className="h-11 w-[60px] rounded-[9px] object-cover" />
                    <span className="font-bold text-ink group-hover:text-primary">{post.title}</span>
                  </Link>
                </td>
                <td className="relative pl-px font-medium text-text">
                  <span className="absolute inset-x-0 top-0 h-px bg-line" />
                  {post.published}
                </td>
                <td className="relative pl-px font-semibold text-ink">
                  <span className="absolute inset-x-0 top-0 h-px bg-line" />
                  {post.reach}
                </td>
                <td className="relative pl-px font-semibold text-ink">
                  <span className="absolute inset-x-0 top-0 h-px bg-line" />
                  {post.saves}
                </td>
                <td className="relative pl-px">
                  <span className="absolute top-0 right-[23px] left-0 h-px bg-line" />
                  <span className="inline-block w-[71px] font-bold text-ink">{post.rate}</span>
                  <span className="relative inline-block h-2 w-[118px] rounded-[5px] bg-hint align-middle">
                    <span className="absolute inset-y-0 left-0 rounded-[5px] bg-primary" style={{ width: 118 * post.share }} />
                  </span>
                  <Link
                    href={post.href}
                    aria-label={`Detail: ${post.title}`}
                    className={clsx("absolute top-[23px] left-[237px] text-muted hover:text-primary", FOCUS)}
                  >
                    <NextIcon size={18} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/** "Součet dosahů": 324 × 111 card; the charted one is tinted with a 1.5 px Terakota border. */
function MetricCard({ tile, active, href }: { tile: MetricTile; active: boolean; href: string }) {
  const Icon = tile.chart ? ChartIcon : InfoIcon;
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={clsx(
        "relative block h-[111px] w-[324px] rounded-[17px] transition-colors duration-200",
        active ? "border-[1.5px] border-primary bg-hint" : "border border-line bg-paper hover:bg-hint",
        FOCUS,
      )}
    >
      <span
        className={clsx(
          "absolute top-[13px] left-[17px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap",
          active ? "text-primary" : "text-text",
        )}
      >
        {tile.label}
      </span>
      <span className="absolute top-[46px] left-[17px] text-[30px] leading-[41px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">
        {tile.value}
      </span>
      <DeltaChip delta={tile.delta} className="absolute top-[54px] left-[194px]" />
      <Icon size={17} className={clsx("absolute top-[15px] left-[282px]", active ? "text-primary" : "text-muted")} />
    </Link>
  );
}
