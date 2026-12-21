import clsx from "clsx";
import { ActionButton } from "@/components/approval/parts";
import { InstagramPreview } from "@/components/editor/NetworkPreview";
import { NEW_POST } from "@/components/editor/routes";
import { ArrowRightIcon, CompareIcon, InfoIcon, PlusIcon, SmallTickIcon } from "@/components/icons";
import Link from "next/link";
import type { PostResult } from "@/lib/domain-results";
import { Card, FOCUS, ResultsHeader } from "./parts";
import { RESULTS, RESULTS_COMPARE, RESULTS_METHOD } from "./routes";

/** "22 / Ráno na hřebeni" (Figma 4:23): the post as published and its first 72 hours. */
export function PostResultView({ result, compare = RESULTS_COMPARE }: { result: PostResult; compare?: string }) {
  return (
    <>
      <ResultsHeader
        fallback={RESULTS}
        title={result.title}
        subtitle={result.subtitle}
        actions={
          <>
            <ActionButton href={compare} tone="outline" icon={<CompareIcon />} className="mt-px h-11 w-[155px]">
              Porovnat
            </ActionButton>
            <ActionButton href={NEW_POST} tone="primary" bold raised icon={<PlusIcon />} className="mt-px -ml-px h-11 w-[266px]">
              Připravit další variantu
            </ActionButton>
          </>
        }
      />

      <div className="relative mt-[30px] h-[713px]">
        {/* "Náhled publikace": the card sits 27 px into a 496 px column */}
        <div className="absolute top-[27px] left-[27px]">
          <InstagramPreview
            width={442}
            mediaHeight={448}
            profile={result.preview.profile}
            text={result.preview.text}
            media={{ kind: "photo", src: result.preview.image }}
            duration={result.preview.duration}
          />
        </div>

        {/* "Výkon za 72 hodin": x 564 */}
        <Card shadow className="absolute top-0 right-0 left-[516px] h-[475px]" aria-labelledby="vykon">
          <h2
            id="vykon"
            className="absolute top-[22px] left-[24px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
          >
            Prvních 72 hodin
          </h2>
          {result.complete && (
            <span className="absolute top-[22px] right-[24px] flex h-7 items-center gap-[6px] rounded-[9px] bg-mint px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-green">
              <SmallTickIcon size={14} />
              Data kompletní
            </span>
          )}
          <dl className="absolute top-[80px] right-[24px] left-[24px] flex gap-[13px]">
            {result.metrics.map((metric) => (
              <div key={metric.label} className="relative h-[97px] min-w-0 flex-1 rounded-[14px] bg-well whitespace-nowrap">
                <dt className="absolute top-[13px] left-[17px] text-[14px] leading-[19px] font-semibold tracking-[-0.004em] text-muted">
                  {metric.label}
                </dt>
                <dd className="absolute top-[40px] left-[17px] text-[28px] leading-[38px] font-bold tracking-[-0.025em] text-ink">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
          <h3 className="absolute top-[211px] left-[24px] text-[18px] leading-[25px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink">
            {result.benchmark.title}
          </h3>
          {result.benchmark.rows.map((row, i) => {
            const top = 264 + i * 52;
            return (
              <div key={row.label}>
                <span
                  className="absolute left-[24px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-text"
                  style={{ top }}
                >
                  {row.label}
                </span>
                <span className="absolute right-[150px] left-[194px] h-[15px] rounded-[5px] bg-well" style={{ top: top + 3 }}>
                  <span
                    className={clsx("absolute inset-y-0 left-0 rounded-[5px]", row.median ? "bg-[var(--bar-median)]" : "bg-primary")}
                    style={{ width: `${Math.round(row.share * 1000) / 10}%` }}
                  />
                </span>
                <span
                  className="absolute right-[24px] w-[106px] text-[17px] leading-[23px] font-bold tracking-[-0.014em] whitespace-nowrap text-ink"
                  style={{ top: top - 2 }}
                >
                  {row.value}
                </span>
              </div>
            );
          })}
          <span className="absolute top-[376px] right-[24px] left-[24px] h-px bg-line" />
          <p className="absolute top-[403px] left-[24px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-text">
            {result.benchmark.note}
          </p>
          <ActionButton
            href={RESULTS_METHOD}
            tone="hint"
            icon={<InfoIcon size={18} />}
            className="absolute top-[397px] right-[24px] h-9 w-[147px] rounded-[9px]"
          >
            Metodika
          </ActionButton>
        </Card>

        {/* "Další test": y 693 */}
        <Card radius={18} className="absolute top-[494px] right-0 left-[516px] h-[219px]" aria-labelledby="dalsi-test">
          <p className="absolute top-[20px] left-[24px] text-[12px] leading-[17px] font-bold tracking-[0.08em] whitespace-nowrap text-primary">
            DALŠÍ TEST
          </p>
          <h2
            id="dalsi-test"
            className="absolute top-[53px] left-[24px] text-[23px] leading-[32px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink"
          >
            {result.next.title}
          </h2>
          <p className="absolute top-[103px] right-[24px] left-[24px] text-[16px] leading-[24px] font-medium tracking-[-0.014em] text-text">
            {result.next.text}
          </p>
          <Link
            href={result.next.href}
            className={clsx(
              "absolute top-[162px] left-[24px] flex h-[37px] items-center gap-2 rounded-[8px] text-[15px] leading-[21px] font-bold tracking-[-0.014em] whitespace-nowrap text-primary hover:underline",
              FOCUS,
            )}
          >
            {result.next.link}
            <ArrowRightIcon size={17} />
          </Link>
        </Card>
      </div>
    </>
  );
}
