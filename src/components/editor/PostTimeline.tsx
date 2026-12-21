import clsx from "clsx";
import type { ReactNode } from "react";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type PostDraft, type PublishPlan } from "@/lib/domain";
import { ArrowLink, CheckDot, type ChipTone, FlowButton, FlowHeader, HeaderAction, Panel, profileHandle, StatusChip } from "./parts";
import { ACCOUNTS, byTime, type DraftState, HISTORY, NEW_POST, NOTIFICATIONS, REQUEST, TERMS, variantHref, variantTime, withState } from "./routes";

type Row = {
  key: string;
  date: string;
  /** Time under the date: the decision deadline in ink, publication times in terracotta. */
  time?: { text: string; publish: boolean };
  marker: ReactNode;
  title: string;
  detail: string;
  chip: { tone: ChipTone; label: string; href?: string };
};

/** Numbered circle of a stage. */
function StageNumber({ n }: { n: number }) {
  return (
    <span className="flex size-[32px] items-center justify-center rounded-[16px] bg-well text-[14px] leading-[19px] font-bold tracking-[-0.01em] text-text">
      {n}
    </span>
  );
}

/**
 * "O05 / Časová osa příspěvku" (Figma 24:3038): every stage from the brief to the results with
 * its date and state, who is next, and the checks before publication. Shows the state while
 * the variants are being finished, as in the prototype's default.
 */
export function PostTimeline({ draft, plan, state }: { draft: PostDraft; plan: PublishPlan; state: DraftState }) {
  const day = weekdayShortDate(fromKey(draft.date));
  const variants = byTime(draft.variants, state);
  const networks = variants.map((variant) => NETWORK_LABEL[variant.network]).join(" a ");
  const editor = variantHref(draft.variants[0].network, "", state);

  const rows: Row[] = [
    {
      key: "brief",
      date: weekdayShortDate(fromKey(plan.brief.date)),
      marker: <StageNumber n={1} />,
      title: "Zadání a podklady",
      detail: `${draft.author}  ·  ${plan.brief.attachments}`,
      chip: { tone: "done", label: "Hotovo", href: withState(NEW_POST, state) },
    },
    {
      key: "content",
      date: weekdayShortDate(fromKey(plan.content.date)),
      marker: <StageNumber n={2} />,
      title: "Texty a náhledy",
      detail: `${draft.author}  ·  ${networks}`,
      chip: { tone: "active", label: "Rozpracováno", href: withState(HISTORY, state) },
    },
    {
      key: "times",
      date: "Před kontrolou",
      marker: <StageNumber n={3} />,
      title: "Volba času",
      detail: "Každá síť má vlastní termín.",
      chip: { tone: "draft", label: "Návrh", href: withState(TERMS, state) },
    },
    {
      key: "decision",
      date: weekdayShortDate(fromKey(plan.decideBy.date)),
      time: { text: plan.decideBy.time, publish: false },
      marker: <StageNumber n={4} />,
      title: "Rozhodnutí o vydání",
      detail: `${draft.approver}  ·  nejpozději do ${plan.decideBy.time}`,
      chip: { tone: "idle", label: "Čeká na žádost", href: withState(REQUEST, state) },
    },
    ...variants.map((variant) => {
      const name = draft.profile[variant.network]?.name ?? draft.brand;
      const where = variant.network === "linkedin" || variant.network === "facebook" ? `na stránce ${name}` : `na ${profileHandle(variant.network, name)}`;
      return {
        key: variant.network,
        date: day,
        time: { text: variantTime(variant, state), publish: true },
        marker: <NetworkBadge network={variant.network} size={30} />,
        title: `${NETWORK_LABEL[variant.network]}  /  ${POST_FORMAT_LABEL[variant.format]}`,
        detail: `Automatické vydání ${where}`,
        chip: { tone: "idle" as const, label: "Bez schválení" },
      };
    }),
    {
      key: "results",
      date: "Po 72 hodinách",
      marker: <StageNumber n={variants.length + 4} />,
      title: "Vyhodnocení výsledků",
      detail: `${plan.results.analyst}  ·  ${plan.results.metrics}`,
      chip: { tone: "idle", label: "Čeká na vydání" },
    },
  ];
  const pitch = 97;

  return (
    <>
      <FlowHeader
        backHref={editor}
        backLabel="Zpět do editoru"
        title="Časová osa příspěvku"
        subtitle={`${draft.title}    /    ${draft.brand}    /    ${draft.campaign}`}
      >
        <HeaderAction tone="secondary" href={withState(HISTORY, state)} x={1013} y={111} width={173} height={44}>
          Historie úprav
        </HeaderAction>
        <HeaderAction tone="primary" href="/plan" x={1200} y={111} width={192} height={44}>
          Zobrazit plán
        </HeaderAction>
      </FlowHeader>

      <div className="mt-[31px] flex gap-[19px]">
        <Panel label="Od zadání po výsledky" className="h-[796px] w-[849px]">
          <h2 className="absolute top-[21px] left-[25px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            Od zadání po výsledky
          </h2>
          <p className="absolute top-[29px] left-[699px] w-[125px] text-[14px] leading-[20px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
            {"Praha  ·  SEČ"}
          </p>
          <span aria-hidden="true" className="absolute top-[75px] left-[24px] h-px w-[798px] bg-line" />
          <span
            aria-hidden="true"
            className="absolute top-[118px] left-[191px] w-[2px] bg-line"
            style={{ height: (rows.length - 1) * pitch + 19 }}
          />
          <ol>
            {rows.map((row, i) => {
              const y = i * pitch;
              return (
                <li key={row.key}>
                  <p
                    className="absolute left-[26px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text"
                    style={{ top: 108 + y }}
                  >
                    {row.date}
                  </p>
                  {row.time && (
                    <p
                      className={clsx(
                        "absolute left-[26px] font-bold tracking-[-0.01em] whitespace-nowrap",
                        row.time.publish ? "text-[17px] leading-[23px] text-primary" : "text-[16px] leading-[22px] text-ink",
                      )}
                      style={{ top: 130 + y }}
                    >
                      {row.time.text}
                    </p>
                  )}
                  <span className="absolute flex size-[32px] items-start justify-center" style={{ top: 110 + y, left: 176 }}>
                    {row.marker}
                  </span>
                  <p
                    className="absolute left-[230px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] whitespace-pre text-ink"
                    style={{ top: 100 + y }}
                  >
                    {row.title}
                  </p>
                  <p
                    className="absolute left-[230px] w-[414px] text-[14px] leading-[20px] font-medium tracking-[-0.01em] whitespace-pre-wrap text-muted"
                    style={{ top: 131 + y }}
                  >
                    {row.detail}
                  </p>
                  {i < rows.length - 1 && (
                    <span aria-hidden="true" className="absolute left-[230px] h-px w-[581px] bg-line" style={{ top: 172 + y }} />
                  )}
                  <StatusChip tone={row.chip.tone} href={row.chip.href} className="absolute left-[657px]" style={{ top: 111 + y }}>
                    {row.chip.label}
                  </StatusChip>
                </li>
              );
            })}
          </ol>
        </Panel>

        <div className="flex w-[476px] shrink-0 flex-col gap-[18px]">
          <Panel label="Kdo je na řadě" className="h-[425px] w-[476px]">
            <p className="absolute top-[25px] left-[23px] text-[12px] leading-[17px] font-bold tracking-[0.05em] whitespace-nowrap text-primary">
              KDO JE NA ŘADĚ
            </p>
            <h2 className="absolute top-[65px] left-[23px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
              {variants.length > 1 ? "Dokončit obě varianty" : "Dokončit variantu"}
            </h2>
            <p className="absolute top-[108px] left-[23px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap text-primary">
              {draft.author}
            </p>
            <p className="absolute top-[158px] left-[23px] w-[425px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-text">
              {`Zkontroluj text a náhled. Potom vyber čas pro každou síť a pošli ${
                variants.length > 1 ? "obě varianty" : "variantu"
              } ${approverDative(draft.approver)}.`}
            </p>
            <FlowButton href={editor} tone="primary" className="absolute top-[281px] left-[23px] h-[48px] w-[428px]">
              Otevřít editor
            </FlowButton>
            <FlowButton href={withState(TERMS, state)} tone="secondary" className="absolute top-[344px] left-[23px] h-[46px] w-[428px]">
              Vybrat termíny
            </FlowButton>
          </Panel>

          <Panel label="Kontrola před vydáním" className="h-[353px] w-[476px]">
            <h2 className="absolute top-[23px] left-[23px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
              Kontrola před vydáním
            </h2>
            <ul className="text-[15px] leading-[21px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text">
              <li className="absolute top-[78px] left-[24px] flex h-[48px] w-[424px] items-center gap-[12px]">
                <CheckDot glyph={15} />
                {variants.length > 1 ? "Oba účty jsou aktivní" : "Účet je aktivní"}
              </li>
              <li className="absolute top-[149px] left-[24px] flex h-[43px] w-[424px] items-center gap-[12px]">
                <CheckDot glyph={14} />
                Formáty a rozměry odpovídají
              </li>
            </ul>
            <span aria-hidden="true" className="absolute top-[136px] left-[25px] h-px w-[424px] bg-line" />
            <span aria-hidden="true" className="absolute top-[203px] left-[25px] h-px w-[424px] bg-line" />
            <ArrowLink href={ACCOUNTS} className="absolute top-[222px] left-[25px]">
              Zobrazit účty a přístupy
            </ArrowLink>
            <ArrowLink href={NOTIFICATIONS} className="absolute top-[268px] left-[25px]">
              Nastavit upozornění
            </ArrowLink>
          </Panel>
        </div>
      </div>
    </>
  );
}

/** "pošli … Jakubovi": the approver's first name in the dative, for the names of the demo. */
function approverDative(name: string) {
  const first = name.split(/\s+/)[0];
  if (/[aeiouyáéíóúůý]$/i.test(first)) return first;
  return `${first}ovi`;
}
