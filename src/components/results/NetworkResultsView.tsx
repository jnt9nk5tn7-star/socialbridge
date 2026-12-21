import clsx from "clsx";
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
import { BarChart, Card, ChartLegend, DeltaChip, FOCUS, PeriodSwitch, REELS_LABELS, Thumb } from "./parts";
import { BRAND_RESULTS, RESULTS, RESULTS_COMPARE, RESULTS_METHOD, RESULTS_REPORT, networkQuery, withPeriod } from "./routes";

/**
 * "19 / Výsledky" (Figma 4:20) with its states: "20 / Vývoj uložení" (4:21) charts the saves,
 * "28 / Posledních 7 dní" (4:29) and "43 / Uložení za sedm dní" (9:575) the last seven days.
 */
export function NetworkResultsView({ results, metric }: { results: NetworkResults; metric: ChartMetric }) {
  const { period } = results;
  const chart = results.charts[metric];
  const net = networkQuery(results.network);
  const metricQuery: Record<string, string> = { ...net, ...(metric === "ulozeni" ? { metrika: "ulozeni" } : {}) };
  const labels = results.labels ?? REELS_LABELS;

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
          href={withPeriod(RESULTS_REPORT, period, net)}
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
      <div className="absolute top-[125px] right-0 left-0 grid grid-cols-4 gap-4">
        {results.metrics.map((tile) => (
          <MetricCard
            key={tile.label}
            tile={tile}
            active={tile.chart === metric}
            href={
              tile.chart
                ? withPeriod(RESULTS, period, { ...net, ...(tile.chart === "ulozeni" ? { metrika: "ulozeni" } : {}) })
                : RESULTS_METHOD
            }
          />
        ))}
      </div>

      {/* "Srovnání období": y 330 */}
      <Card shadow className="absolute top-[252px] right-[465px] left-0 h-[287px]" aria-labelledby="graf">
        <h2
          id="graf"
          className="absolute top-[17px] left-[22px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
        >
          {chart.title}
        </h2>
        <ChartLegend className="absolute top-[20px] right-[24px]" />
        <BarChart
          chart={chart}
          width="auto"
          barWidth={period === "28" ? 41 : 26.3}
          className="absolute top-[70px] right-[29px] left-[23px]"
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
          href={results.tip.action?.href ?? NEW_POST}
          tone="primary"
          icon={<PlusIcon />}
          className="absolute top-[213px] left-[22px] h-[47px] w-[254px]"
        >
          {results.tip.action?.label ?? "Připravit další variantu"}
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
      <Card shadow className="absolute top-[554px] right-0 left-0 h-[293px]" aria-labelledby="reels">
        <h2
          id="reels"
          className="absolute top-[19px] left-[23px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
        >
          {labels.title}
        </h2>
        <p className="absolute top-[25px] left-[256px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
          {labels.note}
        </p>
        <ActionButton
          href={withPeriod(RESULTS_COMPARE, period, net)}
          tone="hint"
          icon={<CompareIcon />}
          className="absolute top-[13px] right-[24px] h-[37px] w-[145px] rounded-[9px]"
        >
          Porovnat
        </ActionButton>
        <table className="absolute top-[67px] left-[-1px] w-[calc(100%+1px)] border-collapse text-left">
          <thead>
            <tr className="h-[28px] align-top text-[13px] leading-[18px] font-semibold tracking-[-0.004em] text-muted">
              <th className="w-[33%] pl-[24px] font-semibold">Příspěvek</th>
              <th className="w-[17.5%] pl-px font-semibold">Vydáno</th>
              <th className="w-[13.8%] pl-px font-semibold">{labels.columns[0]}</th>
              <th className="w-[13.8%] pl-px font-semibold">{labels.columns[1]}</th>
              <th className="pl-px font-semibold">{labels.columns[2]}</th>
            </tr>
          </thead>
          <tbody>
            {results.top.map((post) => (
              <tr key={post.id} className="group relative h-16 text-[15px] leading-[21px] tracking-[-0.014em]">
                <td className="relative pl-[24px]">
                  <span className="absolute top-0 right-0 left-[23px] h-px bg-line" />
                  <Link href={post.href} className={clsx("flex items-center gap-[15px] rounded-[9px]", FOCUS)}>
                    <Thumb src={post.image} width={60} height={44} className="h-11 w-[60px] rounded-[9px]" />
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
                    className={clsx("absolute top-[23px] right-[24px] text-muted hover:text-primary", FOCUS)}
                  >
                    <NextIcon size={18} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {results.top.length === 0 && (
          <div className="absolute top-[96px] right-[23px] left-[23px] flex h-[150px] flex-col items-center justify-center gap-2 rounded-[14px] bg-well text-center">
            <p className="text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">Zatím tu nejsou žádné příspěvky s daty</p>
            <p className="text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-muted">
              Po vydání příspěvku se tu objeví jeho dosah a výsledky za prvních 72 hodin.
            </p>
          </div>
        )}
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
        "relative block h-[111px] w-full rounded-[17px] transition-colors duration-200",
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
      <DeltaChip delta={tile.delta} className="absolute top-[54px] right-[24px]" />
      <Icon size={17} className={clsx("absolute top-[15px] right-[25px]", active ? "text-primary" : "text-muted")} />
    </Link>
  );
}
