import clsx from "clsx";
import Link from "next/link";
import { ActionButton } from "@/components/approval/parts";
import { ArrowUpRightIcon, ChartIcon, FileIcon } from "@/components/icons";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { NETWORK_LABEL } from "@/lib/domain";
import type { BrandResults } from "@/lib/domain-results";
import { Card, DeltaChip, FOCUS, PeriodSwitch, ResultsHeader } from "./parts";
import { BRAND_RESULTS, BRAND_SUMMARY, RESULTS, withPeriod } from "./routes";

const HEAD = "absolute top-[18px] text-[14px] leading-[19px] font-semibold tracking-[-0.004em] whitespace-nowrap text-muted";
const LABEL = "absolute text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted";

/** "44 / Přehled sítí za 28 dní" (Figma 10:1139) and "45 / … za 7 dní" (10:1140). */
export function BrandResultsView({ brand, name = "Sever Outdoor" }: { brand: BrandResults; name?: string }) {
  const { period } = brand;
  const instagram = brand.rows.find((row) => row.network === "instagram" && row.href);
  return (
    <>
      <ResultsHeader
        fallback={withPeriod(RESULTS, period)}
        title="Výsledky značky"
        subtitle={`${name}    /    ${brand.range}    /    Prvních 72 hodin po vydání`}
        actions={
          <>
            <PeriodSwitch
              period={period}
              hrefs={{ "7": withPeriod(BRAND_RESULTS, "7"), "28": withPeriod(BRAND_RESULTS, "28") }}
            />
            <ActionButton
              href={withPeriod(BRAND_SUMMARY, period)}
              tone="primary"
              bold
              raised
              icon={<FileIcon size={18} />}
              className="ml-px h-[45px] w-[195px]"
            >
              Náhled reportu
            </ActionButton>
          </>
        }
      />

      {/* "Rozsah měření": y 200 */}
      <Card radius={18} aria-label="Rozsah měření" className="relative mt-[31px] h-[143px] w-full whitespace-nowrap">
        <p className="absolute top-[19px] left-6 text-[29px] leading-[40px] font-bold tracking-[-0.025em] text-ink">{brand.networks}</p>
        <p className="absolute top-[72px] left-6 text-[17px] leading-[23px] font-medium tracking-[-0.014em] text-text">{brand.coverage}</p>
        <p className="absolute top-[26px] left-[37.9%] text-[19px] leading-[26px] font-bold tracking-[-0.014em] text-primary">
          Každou síť hodnotíme podle jejího cíle.
        </p>
        <p className="absolute top-[71px] left-[37.9%] text-[16px] leading-[22px] font-medium tracking-[-0.014em] text-text">
          Změna se vztahuje k předchozímu stejně dlouhému období na stejné síti.
        </p>
      </Card>

      {/* "Porovnání sítí": y 362 */}
      <Card
        shadow
        aria-label="Porovnání sítí"
        className="relative mt-[19px] w-full"
        style={{ height: brand.rows.length ? 64 + brand.rows.length * 97 : 200 }}
      >
        <p className={clsx(HEAD, "left-[21px]")}>Profil</p>
        <p className={clsx(HEAD, "left-[17.4%]")}>Hlavní metrika</p>
        <p className={clsx(HEAD, "left-[37.8%]")}>Změna</p>
        <p className={clsx(HEAD, "left-[53.6%]")}>Úspěch obsahu</p>
        <p className={clsx(HEAD, "left-[74.0%]")}>Úplná data</p>
        {brand.rows.length === 0 && (
          <div className="absolute top-[56px] right-[21px] left-[21px] flex h-[120px] items-center justify-between border-t border-line">
            <p className="text-[16px] leading-[22px] font-medium tracking-[-0.014em] text-text">
              Zatím není připojený žádný firemní profil. Výsledky se začnou sbírat po připojení a prvním vydání.
            </p>
            <ActionButton href="/nastaveni/site" tone="primary" icon={<ArrowUpRightIcon size={18} />} className="h-11 w-[180px]">
              Připojit profil
            </ActionButton>
          </div>
        )}
        {brand.rows.map((row, i) => {
          const y = i * 97;
          return (
            <div key={row.network}>
              <span className="absolute right-[21px] left-[21px] h-px bg-line" style={{ top: 55 + y }} />
              <NetworkBadge network={row.network} size={30} className="absolute left-[21px]" style={{ top: 88 + y }} />
              <p
                className="absolute left-16 text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
                style={{ top: 91 + y }}
              >
                {NETWORK_LABEL[row.network]}
              </p>
              <p className={clsx(LABEL, "left-[17.4%]")} style={{ top: 72 + y }}>
                {row.main.label}
              </p>
              <p
                className="absolute left-[17.4%] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
                style={{ top: 98 + y }}
              >
                {row.main.value}
              </p>
              <DeltaChip delta={row.delta} className="absolute left-[37.8%]" style={{ top: 86 + y }} />
              <p className={clsx(LABEL, "left-[53.6%]")} style={{ top: 72 + y }}>
                {row.success.label}
              </p>
              <p
                className="absolute left-[53.6%] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
                style={{ top: 98 + y }}
              >
                {row.success.value}
              </p>
              <p
                className="absolute left-[74.0%] text-[16px] leading-[22px] font-semibold tracking-[-0.014em] whitespace-nowrap text-ink"
                style={{ top: 90 + y }}
              >
                {row.complete}
              </p>
              {row.href && (
                <Link
                  href={row.href}
                  className={clsx(
                    "absolute right-[31px] flex h-[39px] w-[117px] items-center justify-center gap-2 rounded-[9px] bg-hint text-[15px] leading-[21px] font-semibold tracking-[-0.014em] text-primary transition-[filter] duration-200 hover:brightness-[0.97]",
                    FOCUS,
                  )}
                  style={{ top: 83 + y }}
                >
                  <ArrowUpRightIcon size={18} />
                  Detail
                </Link>
              )}
            </div>
          );
        })}
      </Card>

      <div className="relative mt-[25px] flex h-11 items-center justify-between">
        <p className="ml-px text-[16px] leading-[22px] font-medium tracking-[-0.014em] whitespace-nowrap text-muted">
          Dosahy, zobrazení a přehrání mají různou definici. Nesčítáme je do jednoho ukazatele.
        </p>
        {instagram?.href && (
          <Link
            href={instagram.href}
            className={clsx(
              "flex h-11 w-[220px] items-center justify-center gap-2 rounded-[12px] border border-line bg-paper text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-ink transition-colors duration-200 hover:bg-hint",
              FOCUS,
            )}
          >
            <NetworkBadge network="instagram" size={20} />
            Detail Instagramu
          </Link>
        )}
      </div>
    </>
  );
}

/** "46 / Souhrn značky" (Figma 10:1141) and "47 / Týdenní souhrn značky" (10:1142). */
export function BrandSummaryView({ brand, name = "Sever Outdoor", short = "Sever" }: { brand: BrandResults; name?: string; short?: string }) {
  const bottom = 249 + Math.max(brand.rows.length, 1) * 92;
  const overview = withPeriod(BRAND_RESULTS, brand.period);
  return (
    <>
      <ResultsHeader
        fallback={overview}
        title="Souhrn za všechny sítě"
        subtitle={`Náhled reportu    /    ${name}    /    ${brand.range}`}
        actions={
          <ActionButton href={overview} tone="outline" icon={<ChartIcon />} className="mt-[2px] h-11 w-[201px]">
            Zpět na přehled
          </ActionButton>
        }
      />

      <Card as="article" shadow aria-labelledby="souhrn" className="relative mt-[32px] w-full" style={{ height: bottom + 95 }}>
        {/* "Zjištění" */}
        <div className="absolute top-[-1px] right-[-1px] left-[-1px] h-[179px] rounded-[18px] border border-line bg-paper whitespace-nowrap">
          <p className="absolute top-6 left-7 text-[12px] leading-[17px] font-bold tracking-[0.08em] whitespace-pre text-primary">
            {`${short.toUpperCase()}    /    TÝMOVÝ REPORT`}
          </p>
          <h2 id="souhrn" className="absolute top-[61px] left-7 text-[32px] leading-[44px] font-bold tracking-[-0.038em] text-ink">
            {brand.summary.headline}
          </h2>
          <p className="absolute top-[121px] left-7 text-[17px] leading-[23px] font-medium tracking-[-0.014em] text-text">
            {brand.summary.text}
          </p>
        </div>

        <p className={clsx(HEAD, "top-[202px] left-[27px]")}>Síť</p>
        <p className={clsx(HEAD, "top-[202px] left-[18.9%]")}>Výkon</p>
        <p className={clsx(HEAD, "top-[202px] left-[38.2%]")}>Změna</p>
        <p className={clsx(HEAD, "top-[202px] left-[54.4%]")}>Další krok</p>
        {brand.rows.map((row, i) => {
          const y = i * 92;
          return (
            <div key={row.network}>
              <span className="absolute right-[29px] left-[27px] h-px bg-line" style={{ top: 244 + y }} />
              <NetworkBadge network={row.network} size={29} className="absolute left-[27px]" style={{ top: 274 + y }} />
              <p
                className="absolute left-[69px] text-[16px] leading-[22px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
                style={{ top: 277 + y }}
              >
                {NETWORK_LABEL[row.network]}
              </p>
              <p className={clsx(LABEL, "left-[18.9%]")} style={{ top: 260 + y }}>
                {row.main.label}
              </p>
              <p
                className="absolute left-[18.9%] text-[19px] leading-[26px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
                style={{ top: 286 + y }}
              >
                {row.main.value}
              </p>
              <p
                className={clsx(
                  "absolute left-[38.2%] text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap",
                  row.delta.trend === "up" ? "text-green" : row.delta.trend === "down" ? "text-[var(--state-changes-fg)]" : "text-muted",
                )}
                style={{ top: 276 + y }}
              >
                {row.delta.text}
              </p>
              <p
                className="absolute left-[54.4%] right-[53px] text-[16px] leading-[22px] font-semibold tracking-[-0.014em] text-ink"
                style={{ top: 276 + y }}
              >
                {row.next}
              </p>
            </div>
          );
        })}
        <span className="absolute right-[29px] left-[27px] h-px bg-line" style={{ top: bottom }} />
        <p
          className="absolute left-[27px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-pre text-muted"
          style={{ top: bottom + 38 }}
        >
          {brand.summary.footer}
        </p>
      </Card>
    </>
  );
}
