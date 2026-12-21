import { ActionButton } from "@/components/approval/parts";
import { NEW_POST } from "@/components/editor/routes";
import { ArrowUpRightIcon, InfoIcon, PlusIcon, TrendIcon } from "@/components/icons";
import type { RankedPost, RankLabels } from "@/lib/domain-results";
import { Card, REELS_LABELS, ResultsHeader, ShareBar, Thumb, ValueRow } from "./parts";
import { RESULTS, RESULTS_METHOD } from "./routes";

/** "21 / Porovnání obsahu" (Figma 4:22): three Reels side by side and what to try next. */
export function CompareView({
  posts,
  subtitle,
  next,
  labels = REELS_LABELS,
  back = RESULTS,
}: {
  posts: RankedPost[];
  subtitle: string;
  next: string;
  labels?: RankLabels;
  back?: string;
}) {
  return (
    <>
      <ResultsHeader
        fallback={back}
        title={labels.compareTitle}
        subtitle={subtitle}
        actions={
          <ActionButton href={RESULTS_METHOD} tone="outline" icon={<InfoIcon size={18} />} className="h-11 w-[194px]">
            Jak číst výsledky
          </ActionButton>
        }
      />

      {/* Cards: y 200, 434 × 568, 21 px apart */}
      <div className="mt-[31px] flex gap-[21px]">
        {posts.map((post, i) => (
          <Card key={post.id} as="article" shadow className="relative h-[568px] min-w-0 flex-1">
            <Thumb
              src={post.image}
              width={404}
              height={196}
              priority
              className="absolute top-[13px] left-[13px] h-[196px] w-[calc(100%-26px)] rounded-[12px]"
            />
            {i === 0 && (
              <span className="absolute top-[27px] left-[26px] flex h-7 items-center gap-[6px] rounded-[9px] bg-[var(--apricot)] px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.004em] whitespace-nowrap text-espresso">
                <TrendIcon />
                {`Nejvyšší ${labels.columns[2].toLowerCase()}`}
              </span>
            )}
            <h2 className="absolute top-[228px] left-[18px] text-[21px] leading-[29px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink">
              {post.title}
            </h2>
            <p className="absolute top-[264px] left-[18px] text-[14px] leading-[19px] font-medium tracking-[-0.004em] whitespace-nowrap text-muted">
              {post.published}
            </p>
            <div className="absolute top-[307px] right-[22px] left-[18px] flex flex-col gap-[2px]">
              <ValueRow label={labels.columns[0]} value={post.reach} />
              <ValueRow label={labels.columns[1]} value={post.saves} />
              <ValueRow label={labels.columns[2]} value={post.rate} accent />
            </div>
            <ShareBar share={post.share} width="auto" className="absolute top-[464px] right-[22px] left-[18px]" />
            <ActionButton
              href={post.href}
              tone="hint"
              icon={<ArrowUpRightIcon size={18} />}
              className="absolute top-[501px] right-[22px] left-[18px] h-11"
            >
              Detail příspěvku
            </ActionButton>
          </Card>
        ))}
        {posts.length === 0 && (
          <Card as="div" className="flex h-[240px] w-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-[19px] leading-[26px] font-bold tracking-[-0.014em] text-ink">Zatím není co porovnat</p>
            <p className="text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-muted">
              Porovnání se naplní, jakmile budou mít vydané příspěvky první data.
            </p>
          </Card>
        )}
      </div>

      {/* "Test dalšího tématu": y 786 */}
      <Card radius={18} className="relative mt-[18px] h-[129px] w-full" aria-labelledby="priste">
        <h2
          id="priste"
          className="absolute top-[18px] left-[23px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-primary"
        >
          Co vyzkoušet příště
        </h2>
        <p className="absolute top-[62px] left-[23px] text-[16px] leading-[22px] font-medium tracking-[-0.014em] whitespace-nowrap text-ink">
          {next}
        </p>
        <ActionButton
          href={NEW_POST}
          tone="primary"
          icon={<PlusIcon />}
          className="absolute top-[39px] right-[28px] h-[47px] w-[262px]"
        >
          Připravit další variantu
        </ActionButton>
      </Card>
    </>
  );
}
