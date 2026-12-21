import clsx from "clsx";
import Image from "next/image";
import { FORMAT_NOUN } from "@/components/approval/format";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { fromKey, longDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL, type Network, type PostDraft, type PostFormat, type PublicationState } from "@/lib/domain";
import { type ChipTone, FlowButton, FlowHeader, HeaderAction, Panel, StatusChip } from "./parts";
import { PostStepper } from "./PostStepper";
import {
  ACCOUNTS,
  byTime,
  draftSteps,
  type DraftState,
  NETWORK_LOCATIVE,
  type PublicationStage,
  publicationHref,
  RESULT,
  TIMELINE,
  variantsCount,
  variantTime,
  withState,
} from "./routes";

/** "LI–1812–01": the demo id a network gives the post, from its code, the day and the order. */
const NETWORK_CODE: Record<Network, string> = { instagram: "IG", facebook: "FB", linkedin: "LI", tiktok: "TT" };

function demoId(network: Network, date: string, order: number) {
  const [, month, day] = date.split("-");
  return `${NETWORK_CODE[network]}–${day}${month}–${String(order).padStart(2, "0")}`;
}

/** Part of the day a time falls in, and its adjective for "Přejít k večernímu vydání". */
function partOfDay(time: string) {
  const hour = Number(time.slice(0, 2));
  if (hour < 11) return { noun: "ráno", adjective: "rannímu" };
  if (hour < 17) return { noun: "odpoledne", adjective: "odpolednímu" };
  return { noun: "večer", adjective: "večernímu" };
}

/** "Reel" stays capitalised as a name, other formats are common nouns ("fotka"). */
function formatNoun(format: PostFormat) {
  return format === "reel" ? FORMAT_NOUN.reel.nom : FORMAT_NOUN[format].nom.toLowerCase();
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const CHIP: Record<PublicationState, { tone: ChipTone; label: string }> = {
  published: { tone: "done", label: "Vydáno" },
  scheduled: { tone: "active", label: "V plánu" },
  unconfirmed: { tone: "problem", label: "Neověřeno" },
  missing: { tone: "draft", label: "Nenalezeno" },
};

/** The later variant's state in each outcome; the earlier one is already out. */
const LAST_STATE: Record<PublicationStage, PublicationState> = {
  first: "scheduled",
  both: "published",
  unconfirmed: "unconfirmed",
  retry: "missing",
};

/** Second line of the active "Vydání" step. */
const STEP_DETAIL: Record<PublicationStage, string> = {
  first: "Probíhá",
  both: "Potvrzeno",
  unconfirmed: "K ověření",
  retry: "Kontrola",
};

type BarTone = "hint" | "mint" | "sand";

const BAR_TONE: Record<BarTone, string> = { hint: "bg-hint", mint: "bg-mint", sand: "bg-sand" };

/** What one outcome says: the page title, the bar under the networks and the side panel. */
type Outcome = {
  title: string;
  bar: { tone: BarTone; text: string };
  heading: string;
  text: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

/** Pitch of the network rows ("08:15" LinkedIn, "18:30" Instagram). */
const ROW = 226;

/**
 * "O06–O10 / Den vydání": a walk through the publication day of the demo draft. Each network
 * reports its own confirmation; when one does not come, the page leads to checking the
 * profile (O09) and to a single new attempt (O10). Nothing here changes the plan or posts.
 */
export function PublicationDay({ draft, state, stage }: { draft: PostDraft; state: DraftState; stage: PublicationStage }) {
  const variants = byTime(draft.variants, state);
  const first = variants[0];
  const last = variants[variants.length - 1];
  const timeline = withState(TIMELINE, state);
  const lastTime = variantTime(last, state);

  const describe = (network: Network, format: PostFormat, time: string, publication: PublicationState, order: number) => {
    switch (publication) {
      case "published":
        return { text: "Síť vrátila potvrzení a přidělila příspěvku vlastní ID.", meta: `Ukázkové ID  ·  ${demoId(network, draft.date, order)}` };
      case "scheduled":
        return { text: `Naplánováno na ${partOfDay(time).noun}. Počkáme na zvolený čas a ověříme připojení.`, meta: "Odpovídá  ·  Social Bridge" };
      case "unconfirmed":
        return {
          text: "Po odeslání chybí potvrzení ze sítě. Další pokus je do ověření pozastavený.",
          meta: `Další krok  ·  ověřit, zda už je ${formatNoun(format)} na profilu`,
        };
      case "missing":
        return {
          text: `V tomto příkladu ${NETWORK_LABEL[network]} potvrdil neúspěšné odeslání a na profilu není žádná kopie.`,
          meta: "Stav  ·  připraveno k jednomu novému pokusu",
        };
    }
  };

  const outcomes: Record<PublicationStage, Outcome> = {
    first: {
      title: "Den vydání",
      bar: { tone: "hint", text: "Každá síť má svůj termín a vlastní potvrzení." },
      heading: "Pokračovat v ukázce",
      text: "V ukázce si můžeš přehrát hladký průběh i situaci, kdy po vydání druhé varianty nepřijde potvrzení.",
      primary: { label: `Přejít k ${partOfDay(lastTime).adjective} vydání`, href: publicationHref("both", state) },
      secondary: { label: "Co když chybí potvrzení?", href: publicationHref("unconfirmed", state) },
    },
    both: {
      title: variants.length === 2 ? "Obě sítě potvrdily vydání" : "Všechny sítě potvrdily vydání",
      bar: { tone: "mint", text: "Výsledky porovnáme po 72 hodinách od vydání každé varianty." },
      heading: "Porovnat s plánem",
      text: `${variants.length === 2 ? "Obě sítě" : "Všechny sítě"} potvrdily své příspěvky. K vyhodnocení použijeme stejné časové okno jako u doporučených termínů.`,
      primary: { label: "Ukázat výsledek po 72 h", href: withState(RESULT, state) },
      secondary: { label: "Zpět na osu", href: timeline },
    },
    unconfirmed: {
      title: `${NETWORK_LABEL[last.network]} nepotvrdil vydání`,
      bar: { tone: "sand", text: `${capitalize(FORMAT_NOUN[first.format].acc)} na ${NETWORK_LOCATIVE[first.network]} znovu neposíláme.` },
      heading: "Nejdřív vyloučit duplicitu",
      text: `Nejdříve ověř stav na ${NETWORK_LOCATIVE[last.network]}. Pokud nelze vydání vyloučit, počkej na potvrzení nebo požádej kolegu o kontrolu.`,
      primary: { label: "Ověřit stav na síti", href: publicationHref("retry", state) },
      secondary: { label: "Zkontrolovat připojení", href: ACCOUNTS },
    },
    retry: {
      title: "Kontrola před opakováním",
      bar: { tone: "hint", text: `Opakování se týká pouze ${FORMAT_NOUN[last.format].gen} na ${NETWORK_LOCATIVE[last.network]}.` },
      heading: `Zopakovat jen ${FORMAT_NOUN[last.format].acc}`,
      text: "Pokud síť potvrdí selhání a na profilu není kopie, můžeš odeslání zopakovat. Původní naplánovaný čas zůstane v historii.",
      primary: { label: "Simulovat nový pokus", href: publicationHref("both", state) },
      secondary: { label: "Neopakovat a vrátit se", href: timeline },
    },
  };
  const outcome = outcomes[stage];

  // As in the prototype, the finished stages open the post's timeline and "Výsledky" the result.
  const steps = draftSteps(draft, { content: variantsCount(draft.variants.length), active: 4, state }).map((step, i) => {
    if (i === 4) return { ...step, detail: STEP_DETAIL[stage] };
    if (i === 5) return { ...step, href: withState(RESULT, state) };
    return { ...step, href: timeline };
  });

  return (
    <>
      <FlowHeader
        backHref={timeline}
        backLabel="Zpět na časovou osu"
        title={outcome.title}
        subtitle={`${draft.title}    /    ${longDate(fromKey(draft.date))}    /    Ukázka průběhu`}
      >
        <HeaderAction tone="secondary" href="/plan" x={1147} y={110} width={245} height={44}>
          Zpět do kalendáře
        </HeaderAction>
      </FlowHeader>
      <PostStepper className="mt-[17px]" steps={steps} active={4} fullHref={timeline} />

      <div className="mt-[21px] flex gap-[20px]">
        <Panel label="Publikace podle sítě" className="h-[708px] w-[801px]">
          <p className="absolute top-[26px] left-[25px] text-[12px] leading-[17px] font-bold tracking-[0.05em] whitespace-nowrap text-primary">
            SIMULACE VYDÁNÍ
          </p>
          <p className="absolute top-[61px] left-[25px] w-[734px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-muted">
            Tato ukázka nemění stav v kalendáři ani nic neodesílá na sítě.
          </p>
          <span aria-hidden="true" className="absolute top-[110px] left-[25px] h-px w-[751px] bg-line" />
          <span
            aria-hidden="true"
            className="absolute top-[172px] left-[107px] w-[2px] bg-line"
            style={{ height: (variants.length - 1) * ROW + 2 }}
          />
          <ol>
            {variants.map((variant, i) => {
              const time = variantTime(variant, state);
              const publication = variant === last ? LAST_STATE[stage] : "published";
              const { text, meta } = describe(variant.network, variant.format, time, publication, i + 1);
              const y = i * ROW;
              return (
                <li key={variant.network}>
                  <p
                    className="absolute left-[23px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink"
                    style={{ top: 178 + y }}
                  >
                    {time}
                  </p>
                  <NetworkBadge network={variant.network} size={30} className="absolute left-[93px]" style={{ top: 175 + y }} />
                  <div className="absolute left-[148px] h-[189px] w-[623px] rounded-[14px] bg-well" style={{ top: 147 + y }}>
                    <h3 className="absolute top-[19px] left-[17px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] whitespace-pre text-ink">
                      {`${NETWORK_LABEL[variant.network]}  /  ${POST_FORMAT_LABEL[variant.format]}`}
                    </h3>
                    <StatusChip tone={CHIP[publication].tone} className="absolute top-[17px] left-[465px]">
                      {CHIP[publication].label}
                    </StatusChip>
                    <p className="absolute top-[67px] left-[17px] w-[577px] text-[15px] leading-[22px] font-medium tracking-[-0.01em] text-text">
                      {text}
                    </p>
                    <p className="absolute top-[139px] left-[17px] text-[14px] leading-[19px] font-semibold tracking-[-0.01em] whitespace-pre text-muted">
                      {meta}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div
            role="status"
            className={clsx("absolute top-[599px] left-[25px] h-[79px] w-[747px] rounded-[14px]", BAR_TONE[outcome.bar.tone])}
          >
            <p className="absolute top-[27px] left-[15px] text-[15px] leading-[21px] font-semibold tracking-[-0.01em] whitespace-nowrap text-text">
              {outcome.bar.text}
            </p>
          </div>
        </Panel>

        <Panel label={outcome.heading} className="h-[708px] w-[523px]">
          <h2 className="absolute top-[27px] left-[25px] text-[22px] leading-[30px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            {outcome.heading}
          </h2>
          <div className="absolute top-[89px] left-[25px] h-[206px] w-[471px] overflow-hidden rounded-[13px] bg-well">
            {"src" in draft.media && <Image src={draft.media.src} alt="" fill sizes="471px" className="object-cover" />}
            <span aria-hidden="true" className="absolute inset-0 bg-[#33253d] opacity-20" />
          </div>
          <h3 className="absolute top-[322px] left-[25px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">
            {draft.title}
          </h3>
          <p className="absolute top-[371px] left-[25px] w-[454px] text-[16px] leading-[23px] font-medium tracking-[-0.01em] text-text">
            {outcome.text}
          </p>
          <FlowButton tone="primary" href={outcome.primary.href} className="absolute top-[547px] left-[25px] h-[49px] w-[471px]">
            {outcome.primary.label}
          </FlowButton>
          <FlowButton tone="secondary" href={outcome.secondary.href} className="absolute top-[613px] left-[25px] h-[47px] w-[471px]">
            {outcome.secondary.label}
          </FlowButton>
        </Panel>
      </div>
    </>
  );
}
