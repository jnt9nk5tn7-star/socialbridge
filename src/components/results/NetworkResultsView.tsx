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
import { DesktopOnly, PhoneOnly } from "@/components/layout/Responsive";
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
    <>
    <PhoneOnly>
      <MobileResults results={results} metric={metric} />
    </PhoneOnly>
    <DesktopOnly>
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
    </DesktopOnly>
    </>
  );
}

/**
 * The results on a phone: the period and the way to all networks and the report first, the four
 * metrics two by two (a chartable one switches the chart), the chart, the tip and the ranked posts.
 */
function MobileResults({ results, metric }: { results: NetworkResults; metric: ChartMetric }) {
  const { period } = results;
  const chart = results.charts[metric];
  const net = networkQuery(results.network);
  const metricQuery: Record<string, string> = { ...net, ...(metric === "ulozeni" ? { metrika: "ulozeni" } : {}) };
  const labels = results.labels ?? REELS_LABELS;
  // Two bars per bucket in about 240 px of plot next to the 60 px axis.
  const barWidth = Math.max(6, Math.min(24, Math.floor((240 / Math.max(1, chart.buckets.length) - 10) / 2)));

  return (
    <>
      <h1 className="text-[26px] leading-[34px] font-bold tracking-[-0.035em] text-ink">Výsledky</h1>
      <p className="mt-1 flex items-center gap-2 text-[14px] leading-[20px] font-medium text-muted">
        <NetworkBadge network={results.network} size={18} />
        <span className="font-semibold text-text">{NETWORK_LABEL[results.network]}</span>
        <span>· {results.range}</span>
      </p>
      <p className="mt-[2px] text-[13px] leading-[18px] font-medium text-muted">{results.coverage}</p>

      <nav aria-label="Délka období" className="mt-4 grid h-10 grid-cols-2 gap-[3px] rounded-[12px] bg-segment p-1">
        {(["7", "28"] as const).map((value) => (
          <Link
            key={value}
            href={withPeriod(RESULTS, value, metricQuery)}
            aria-current={value === period ? "page" : undefined}
            className={clsx(
              "flex items-center justify-center rounded-[9px] text-[14px] leading-[19px] tracking-[-0.01em] transition-colors duration-200",
              value === period ? "bg-segment-active font-bold text-ink shadow-[0_1px_2px_#0f1a3d14]" : "font-semibold text-segment-text",
              FOCUS,
            )}
          >
            {value === "7" ? "7 dní" : "28 dní"}
          </Link>
        ))}
      </nav>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <ActionButton href={withPeriod(BRAND_RESULTS, period)} tone="outline" icon={<LayersIcon />} className="h-10 text-[14px]">
          Všechny sítě
        </ActionButton>
        <ActionButton href={withPeriod(RESULTS_REPORT, period, net)} tone="primary" bold raised icon={<FileIcon size={18} />} className="h-10 text-[14px]">
          Report
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {results.metrics.map((tile) => {
          const active = tile.chart === metric;
          return (
            <Link
              key={tile.label}
              href={
                tile.chart
                  ? withPeriod(RESULTS, period, { ...net, ...(tile.chart === "ulozeni" ? { metrika: "ulozeni" } : {}) })
                  : RESULTS_METHOD
              }
              aria-current={active ? "true" : undefined}
              className={clsx(
                "flex min-h-[96px] flex-col gap-1 rounded-[14px] p-3 transition-colors duration-200",
                active ? "border-[1.5px] border-primary bg-hint" : "border border-line bg-paper",
                FOCUS,
              )}
            >
              <span className={clsx("text-[13px] leading-[18px] font-semibold", active ? "text-primary" : "text-text")}>{tile.label}</span>
              <span className="text-[22px] leading-[30px] font-bold tracking-[-0.03em] text-ink">{tile.value}</span>
              <DeltaChip delta={tile.delta} className="h-6 px-2 text-[11px]" />
            </Link>
          );
        })}
      </div>

      <Card shadow radius={16} className="mt-4 p-3" aria-labelledby="graf-mobil">
        <h2 id="graf-mobil" className="text-[17px] leading-[23px] font-bold tracking-[-0.02em] text-ink">
          {chart.title}
        </h2>
        <ChartLegend className="mt-1 flex-wrap" />
        <BarChart chart={chart} width="100%" barWidth={barWidth} plot={140} className="mt-4" />
      </Card>

      <Card radius={16} className="mt-3 p-4" aria-labelledby="tip-mobil">
        <p className="text-[11px] leading-[16px] font-bold tracking-[0.07em] text-primary">TIP DO PLÁNU</p>
        <h2 id="tip-mobil" className="mt-2 text-[19px] leading-[25px] font-bold tracking-[-0.022em] text-ink">
          {results.tip.title}
        </h2>
        <p className="mt-2 text-[14px] leading-[21px] font-medium text-text">{results.tip.text}</p>
        <div className="mt-3 flex gap-2">
          <ActionButton href={results.tip.action?.href ?? NEW_POST} tone="primary" icon={<PlusIcon />} className="h-11 min-w-0 flex-1 text-[14px]">
            <span className="truncate">{results.tip.action?.label ?? "Připravit další variantu"}</span>
          </ActionButton>
          <ActionButton href={results.tip.href} tone="outline-accent" icon={<ArrowUpRightIcon size={18} />} className="h-11 px-3 text-[14px]">
            Detail
          </ActionButton>
        </div>
      </Card>

      <Card shadow radius={16} className="mt-3 pt-3" aria-labelledby="reels-mobil">
        <div className="flex items-start justify-between gap-2 px-3">
          <div className="min-w-0">
            <h2 id="reels-mobil" className="text-[17px] leading-[23px] font-bold tracking-[-0.02em] text-ink">
              {labels.title}
            </h2>
            <p className="mt-[2px] text-[12.5px] leading-[17px] font-medium text-muted">{labels.note}</p>
          </div>
          <ActionButton href={withPeriod(RESULTS_COMPARE, period, net)} tone="hint" icon={<CompareIcon />} className="h-9 shrink-0 rounded-[9px] px-3 text-[13px]">
            Porovnat
          </ActionButton>
        </div>
        <ul className="mt-2">
          {results.top.map((post) => (
            <li key={post.id} className="border-t border-line first:border-t-0">
              <Link href={post.href} className={clsx("flex items-center gap-3 px-3 py-3 active:bg-hint", FOCUS)}>
                <Thumb src={post.image} width={56} height={44} className="h-11 w-14 shrink-0 rounded-[9px]" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-ink">{post.title}</span>
                  <span className="line-clamp-2 text-[12px] leading-[17px] font-medium text-muted">
                    {`${post.published} · ${labels.columns[0]} ${post.reach} · ${labels.columns[1]} ${post.saves}`}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-[13px] leading-[18px] font-bold text-ink">{post.rate}</span>
                    <span className="relative h-[6px] flex-1 rounded-[4px] bg-hint">
                      <span className="absolute inset-y-0 left-0 rounded-[4px] bg-primary" style={{ width: `${Math.round(post.share * 100)}%` }} />
                    </span>
                  </span>
                </span>
                <NextIcon size={16} className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
        {results.top.length === 0 && (
          <div className="mx-3 mb-3 rounded-[12px] bg-well p-4 text-center">
            <p className="text-[15px] leading-[21px] font-bold text-ink">Zatím tu nejsou žádné příspěvky s daty</p>
            <p className="mt-1 text-[13px] leading-[19px] font-medium text-muted">Po vydání příspěvku se tu objeví jeho dosah a výsledky za prvních 72 hodin.</p>
          </div>
        )}
      </Card>
    </>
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
