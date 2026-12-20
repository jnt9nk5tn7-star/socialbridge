import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/approval/parts";
import { ArrowLeftIcon, CalendarIcon, ChartIcon, ImageIcon, LayersIcon, MountainIcon } from "@/components/icons";
import { BackButton } from "@/components/post/BackButton";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { StateBadge } from "@/components/ui/StateBadge";
import { fromKey, weekdayShortDate } from "@/lib/calendar";
import { NETWORK_LABEL, POST_FORMAT_LABEL } from "@/lib/domain";
import type { PostMedia, PostRecord, PostRecordPanel } from "@/lib/domain-results";
import { Card, FOCUS, ResultsHeader, Thumb } from "./parts";
import { RESULTS, RESULTS_COMPARE, networkQuery, withPeriod } from "./routes";

const PLAN = "/plan";
const DRAFTS = "/knihovna/koncepty";

/** "Po 14. 12. 2026 v 07:30" */
export function postWhen(post: Pick<PostRecord, "date" | "time">) {
  const date = fromKey(post.date);
  return `${weekdayShortDate(date)} ${date.getFullYear()} v ${post.time}`;
}

/**
 * Detail of one post (Figma 4:31–4:41, screens 30–40): the content on the left and, on the
 * right, either its results or how it will be released.
 */
export function PostRecordView({ post, fallback = PLAN }: { post: PostRecord; fallback?: string }) {
  const format = POST_FORMAT_LABEL[post.format];
  const missingAccess = post.panel.kind === "release" && post.panel.mode === "missing_access";
  return (
    <>
      <div className="relative">
        <ResultsHeader
          fallback={fallback}
          title={post.title}
          subtitle={`${NETWORK_LABEL[post.network]}    /    ${format}    /    ${postWhen(post)}`}
        />
        <div className={clsx("absolute top-5", missingAccess ? "left-[1182px]" : "left-[1207px]")}>
          {missingAccess ? (
            <Link
              href={renewHref(post)}
              className={clsx(
                "flex h-7 w-[112px] items-center gap-[6px] rounded-[9px] bg-sand px-[10px] text-[12px] leading-[17px] font-bold tracking-[-0.005em] whitespace-nowrap text-amber",
                FOCUS,
              )}
            >
              <span className="size-[6px] rounded-[3px] bg-amber" />
              Chybí přístup
            </Link>
          ) : (
            <StateBadge state={post.state} />
          )}
        </div>
      </div>

      <div className="relative mt-[31px] h-[709px]">
        {/* "Detail obsahu" */}
        <Card as="article" shadow aria-labelledby="obsah" className="absolute top-0 left-0 h-[709px] w-[757px]">
          <Media media={post.media} />
          <div className="absolute top-[445px] left-[24px] flex h-[45px] items-center gap-[11px] whitespace-nowrap">
            <NetworkBadge network={post.network} size={27} />
            <p id="obsah" className="text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">
              {post.brand ?? "Sever Outdoor"}
            </p>
            <p className="text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted">{` /  ${format}`}</p>
          </div>
          <p className="absolute top-[510px] left-[24px] w-[693px] text-[19px] leading-[29px] font-medium tracking-[-0.014em] text-ink">
            {post.caption}
          </p>
          <span className="absolute top-[631px] left-[24px] h-px w-[707px] bg-line" />
          <p className="absolute top-[656px] left-[24px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-pre text-muted">
            {`${post.campaign}    /    ${post.author}`}
          </p>
        </Card>

        <Card as="section" shadow aria-labelledby="panel" className="absolute top-0 left-[778px] h-[709px] w-[566px]">
          <Panel post={post} panel={post.panel} fallback={fallback} />
        </Card>
      </div>
    </>
  );
}

function renewHref(post: PostRecord) {
  return `/nastaveni/site/${post.network}/obnovit`;
}

/** A photo, or the typographic tile of "Médium / 19" (LinkedIn) and its Facebook twin. */
function Media({ media }: { media: PostMedia }) {
  if ("image" in media) {
    return (
      <Thumb
        src={media.image}
        width={717}
        height={404}
        priority
        className="absolute top-[19px] left-[19px] h-[404px] w-[717px] rounded-[13px]"
      />
    );
  }
  const espresso = media.tile.tone === "espresso";
  // Artwork colours: they stay the same in the dark theme, like a photo.
  return (
    <div
      className="absolute top-[19px] left-[19px] h-[404px] w-[717px] overflow-hidden rounded-[13px]"
      style={{ background: espresso ? "#3b2927" : "#ffb975" }}
      aria-hidden
    >
      <p
        className="absolute top-[79.6px] left-[64.53px] text-[120px] leading-[120px] font-black tracking-[-0.04em] whitespace-nowrap"
        style={{ color: espresso ? "#ffb975" : "#3b2927" }}
      >
        {media.tile.lines[0]}
        <br />
        {media.tile.lines[1]}
      </p>
      <span className="absolute top-[52.52px] left-[559.26px]" style={{ color: espresso ? "#d3f785" : "#142040" }}>
        {espresso ? <MountainIcon size={93.21} /> : <LayersIcon size={93.21} />}
      </span>
    </div>
  );
}

const TITLE = "absolute top-[26px] left-[26px] text-[20px] leading-[27px] font-bold tracking-[-0.025em] whitespace-nowrap text-ink";
const SUBTITLE = "absolute top-[69px] left-[26px] text-[15px] leading-[21px] font-medium tracking-[-0.014em] whitespace-pre text-muted";
const MAIN_BUTTON = "absolute top-[578px] left-[26px] h-[49px] w-[512px]";

function Panel({ post, panel, fallback }: { post: PostRecord; panel: PostRecordPanel; fallback: string }) {
  if (panel.kind === "performance") {
    const settled = panel.window === "72h";
    const missing = panel.window === "missing";
    return (
      <>
        <h2 id="panel" className={TITLE}>
          Výkon příspěvku
        </h2>
        <p className={SUBTITLE}>
          {panel.window === "live" ? `Průběžná data k ${panel.asOf ?? "15. 12. ve 12:00"}` : "Prvních 72 hodin po vydání"}
        </p>
        <dl>
          {panel.metrics.map((metric, i) => (
            <div
              key={metric.label}
              className="absolute left-[26px] flex h-[69px] w-[512px] items-center justify-between rounded-[12px] bg-bg px-4 whitespace-nowrap"
              style={{ top: 127 + i * 81 }}
            >
              <dt className="text-[16px] leading-[22px] font-semibold tracking-[-0.014em] text-text">{metric.label}</dt>
              <dd className="text-[22px] leading-[30px] font-bold tracking-[-0.025em] text-ink">{metric.value}</dd>
            </div>
          ))}
        </dl>
        {missing ? (
          <Note className="top-[397px] h-[145px] bg-sand" titleClass="text-amber" title="Data zatím chybí">
            Metriky tohoto příspěvku se ze sítě ještě nestáhly. Doplní se při další synchronizaci a pak se objeví i ve výsledcích.
          </Note>
        ) : (
          <Note className="top-[397px] h-[145px] bg-hint" titleClass="text-primary" title={settled ? "Srovnání po 72 hodinách" : "Výsledek se ještě mění"}>
            {settled
              ? post.format === "reel"
                ? "Porovnej tento Reel s dalšími videi, u nichž už máme úplná data za stejné časové okno."
                : "Porovnej tento příspěvek s dalšími, u nichž už máme úplná data za stejné časové okno."
              : "Od vydání zatím neuplynulo 72 hodin. V žebříčku srovnatelných příspěvků se proto ještě nezobrazuje."}
          </Note>
        )}
        {settled ? (
          <ActionButton
            href={withPeriod(RESULTS_COMPARE, "28", networkQuery(post.network))}
            tone="primary"
            bold
            raised
            icon={<ChartIcon />}
            className={MAIN_BUTTON}
          >
            {post.format === "reel" ? "Porovnat Reels" : "Porovnat příspěvky"}
          </ActionButton>
        ) : (
          <ActionButton
            href={withPeriod(RESULTS, "28", networkQuery(post.network))}
            tone="primary"
            bold
            raised
            icon={<ChartIcon />}
            className={MAIN_BUTTON}
          >
            Přejít na výsledky
          </ActionButton>
        )}
        <Link href={PLAN} className={clsx(SECONDARY, FOCUS)}>
          <CalendarIcon />
          Zpět do plánu
        </Link>
      </>
    );
  }

  const draft = panel.mode === "draft";
  const waiting = draft || panel.mode === "pending";
  const fields: [string, string][] = [
    [waiting ? "Navržený termín" : "Naplánováno na", postWhen(post)],
    ["Způsob publikace", waiting ? "Čeká na schválení" : "Automaticky"],
    ["Schválení", panel.approval],
  ];
  return (
    <>
      <h2 id="panel" className={TITLE}>
        Podrobnosti vydání
      </h2>
      <p className={SUBTITLE}>{"Praha  ·  středoevropský čas"}</p>
      <dl>
        {fields.map(([label, value], i) => (
          <div key={label} className="absolute left-[26px] flex w-[455px] flex-col gap-1 whitespace-pre" style={{ top: 133 + i * 86 }}>
            <dt className="text-[13px] leading-[18px] font-medium tracking-[-0.004em] text-muted">{label}</dt>
            <dd className="text-[17px] leading-[23px] font-bold tracking-[-0.014em] text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      {panel.mode === "ready" && (
        <Note className="top-[400px] h-[133px] bg-mint" titleClass="text-green" title="Vše je připravené">
          Spojení s profilem je v pořádku. Po vydání se tady objeví první výsledky.
        </Note>
      )}
      {panel.mode === "draft" && (
        <Note className="top-[400px] h-[133px] bg-sand" titleClass="text-amber" title="Koncept zůstane v knihovně">
          Dokud koncept neprojde schválením, ve vybraný čas se nic nezveřejní.
        </Note>
      )}
      {panel.mode === "pending" && (
        <Note className="top-[400px] h-[133px] bg-sand" titleClass="text-amber" title="Čeká na schválení">
          Dokud příspěvek někdo neschválí, ve vybraný čas se nic nezveřejní.
        </Note>
      )}
      {panel.mode === "missing_access" && (
        <div className="absolute top-[400px] left-[26px] h-[133px] w-[512px] rounded-[14px] bg-sand">
          <p className="absolute top-3 left-[17px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">
            {NETWORK_LABEL[post.network]} vyžaduje nové přihlášení
          </p>
          <p className="absolute top-[42px] left-[17px] w-[480px] text-[14px] leading-[20px] font-medium tracking-[-0.01em] text-text">
            Termín zůstává v plánu. Obnov přístup ještě před vydáním.
          </p>
          <Link
            href={renewHref(post)}
            className={clsx(
              "absolute top-[77px] left-[17px] flex h-10 w-[190px] items-center justify-center rounded-[10px] border border-line bg-paper text-[15px] leading-[21px] font-bold tracking-[-0.01em] whitespace-pre text-text transition-colors duration-200 hover:bg-hint",
              FOCUS,
            )}
          >
            {"Obnovit přístup  →"}
          </Link>
        </div>
      )}

      {draft ? (
        <ActionButton href={DRAFTS} tone="primary" bold raised icon={<ImageIcon />} className={MAIN_BUTTON}>
          Zobrazit koncepty
        </ActionButton>
      ) : (
        <ActionButton href={PLAN} tone="primary" bold raised icon={<CalendarIcon />} className={MAIN_BUTTON}>
          Zobrazit v plánu
        </ActionButton>
      )}
      <BackButton fallback={fallback} className={clsx(SECONDARY, FOCUS)}>
        <ArrowLeftIcon size={18} />
        Zpět
      </BackButton>
    </>
  );
}

const SECONDARY =
  "absolute top-[639px] left-[26px] flex h-11 w-[512px] items-center justify-center gap-2 rounded-[12px] text-[15px] leading-[21px] font-semibold tracking-[-0.014em] whitespace-nowrap text-muted transition-colors duration-200 hover:bg-hint";

function Note({ className, titleClass, title, children }: { className: string; titleClass: string; title: string; children: ReactNode }) {
  return (
    <div className={clsx("absolute left-[26px] w-[512px] rounded-[14px] tracking-[-0.014em]", className)}>
      <p className={clsx("absolute top-[17px] left-[17px] text-[17px] leading-[23px] font-bold whitespace-nowrap", titleClass)}>{title}</p>
      <p className="absolute top-[55px] left-[17px] w-[475px] text-[15px] leading-[23px] font-medium text-text">{children}</p>
    </div>
  );
}
