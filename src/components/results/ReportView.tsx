import { ActionButton } from "@/components/approval/parts";
import { ChartIcon, InfoIcon } from "@/components/icons";
import type { NetworkReport } from "@/lib/domain-results";
import type { Network } from "@/lib/domain";
import { BarChart, Card, ChartLegend, DeltaBadge, ResultsHeader, Thumb } from "./parts";
import { RESULTS, RESULTS_METHOD, networkQuery, withPeriod } from "./routes";

/** "23 / Report pro vedení" (Figma 4:24) and "29 / Týdenní report" (4:30). */
export function ReportView({ report, network = "instagram" }: { report: NetworkReport; network?: Network }) {
  const results = withPeriod(RESULTS, report.period, networkQuery(network));
  return (
    <>
      <ResultsHeader
        fallback={results}
        title="Report pro vedení"
        subtitle={report.subtitle}
        actions={
          <>
            <ActionButton href={RESULTS_METHOD} tone="outline" icon={<InfoIcon size={18} />} className="mt-[3px] h-11 w-[146px]">
              Metodika
            </ActionButton>
            <ActionButton href={results} tone="primary" bold raised icon={<ChartIcon />} className="mt-[3px] ml-px h-11 w-[191px]">
              Zpět na výsledky
            </ActionButton>
          </>
        }
      />

      {/* "Report / Sever": y 198 */}
      <Card as="article" className="relative mt-[29px] h-[719px] w-full overflow-hidden" aria-labelledby="report">
        {/* "Shrnutí" */}
        <div className="absolute top-[-1px] right-[-1px] left-[-1px] h-[211px] rounded-[18px] border border-line bg-paper">
          <Thumb
            src={report.image}
            width={391}
            height={211}
            priority
            className="absolute top-[-1px] right-0 h-[211px] w-[391px] rounded-tr-[20px]"
          />
          <p className="absolute top-[26px] left-[28px] text-[12px] leading-[17px] font-bold tracking-[0.07em] whitespace-pre text-primary">
            {report.eyebrow}
          </p>
          <h2
            id="report"
            className="absolute top-[65px] left-[28px] text-[31px] leading-[42px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink"
          >
            {report.headline}
          </h2>
          <p className="absolute top-[125px] left-[28px] w-[856px] text-[17px] leading-[26px] font-medium tracking-[-0.014em] text-text">
            {report.summary}
          </p>
        </div>

        <dl>
          {report.metrics.map((metric, i) => {
            const left = 28 + i * 327;
            return (
              <div key={metric.label}>
                <dt
                  className="absolute top-[235px] text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-nowrap text-muted"
                  style={{ left }}
                >
                  {metric.label}
                </dt>
                <dd
                  className="absolute top-[264px] text-[28px] leading-[38px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
                  style={{ left }}
                >
                  {metric.value}
                </dd>
                <dd className="absolute top-[270px]" style={{ left: left + 135 }}>
                  <DeltaBadge delta={metric.delta} />
                </dd>
              </div>
            );
          })}
        </dl>
        <span className="absolute top-[326px] right-[28px] left-[28px] h-px bg-line" />

        <h3 className="absolute top-[352px] left-[28px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
          {report.chart.title}
        </h3>
        <ChartLegend className="absolute top-[356px] right-[571px]" />
        <BarChart
          chart={report.chart}
          width="auto"
          plot={161}
          barWidth={report.period === "28" ? 40.62 : 26}
          className="absolute top-[403px] right-[571px] left-[28px]"
        />

        {/* "Doporučení" */}
        <div className="absolute top-[355px] right-[28px] h-[259px] w-[515px] rounded-[14px] bg-hint tracking-[-0.014em]">
          <h3 className="absolute top-[21px] left-[22px] text-[19px] leading-[26px] font-bold whitespace-nowrap text-primary">
            {report.advice.title}
          </h3>
          <p className="absolute top-[62px] left-[22px] w-[461px] text-[16px] leading-[23px] font-medium text-text">
            {report.advice.finding}
          </p>
          <p className="absolute top-[158px] left-[22px] w-[461px] text-[16px] leading-[23px] font-semibold text-text">
            {report.advice.plan}
          </p>
        </div>

        <span className="absolute top-[638px] right-[28px] left-[28px] h-px bg-line" />
        <p className="absolute top-[666px] left-[28px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted">
          {report.footer}
        </p>
      </Card>
    </>
  );
}
