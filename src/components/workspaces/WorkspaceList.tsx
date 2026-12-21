import clsx from "clsx";
import Link from "next/link";
import { NextIcon, PlusIcon } from "@/components/icons";
import { FOCUS } from "@/components/settings/parts";
import type { Workspace } from "@/lib/domain-settings";
import { Chip, CodeTile, InfoBanner, NEW_WORKSPACE, ProfileIcon, TILE_TONE, WORKSPACES, WsButton } from "./parts";

/** Column offsets of "Prostor / Sociální profily / Tým / Moje role" (from the row's left edge). */
const COLUMNS = { profiles: 385, team: 603, role: 778 };

function WorkspaceRow({ workspace, query }: { workspace: Workspace; query?: string }) {
  const href = workspace.current ? "/plan" : `${WORKSPACES}/${workspace.id}${query ? `?${query}` : ""}`;
  return (
    <li className="relative flex h-[105px] items-center rounded-[20px] border border-line bg-paper px-6">
      <CodeTile
        code={workspace.code}
        tone={workspace.tone}
        size={54}
        radius={17}
        textClassName="text-[19px] leading-[26px] tracking-[-0.01em]"
      />
      <div className="ml-[17px] min-w-0">
        <p className="text-[20px] leading-[27px] font-bold tracking-[-0.03em] whitespace-nowrap text-ink">{workspace.name}</p>
        <p className="mt-[5px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
          {`${workspace.country}  ·  ${workspace.city}`}
        </p>
      </div>
      {workspace.profiles.length === 0 && (
        <span className="absolute text-[14px] leading-[19px] font-medium text-muted" style={{ left: COLUMNS.profiles }}>
          Zatím žádné
        </span>
      )}
      <ul aria-label="Sociální profily" className="absolute flex gap-[10px]" style={{ left: COLUMNS.profiles - 1 }}>
        {workspace.profiles.map((p) => (
          <li key={`${p.network}-${p.name}`} title={p.name}>
            <ProfileIcon network={p.network} size={31} />
          </li>
        ))}
      </ul>
      <ul aria-label="Tým" className="absolute flex" style={{ left: COLUMNS.team - 1 }}>
        {workspace.members
          .filter((m) => m.status === "active")
          .map((m) => (
            <li
              key={m.initials}
              title={m.name}
              className={clsx(
                "-mr-[5px] flex size-9 items-center justify-center rounded-full border-2 border-paper text-[13px] leading-[18px] font-extrabold tracking-[-0.01em]",
                TILE_TONE[m.tone],
              )}
            >
              {m.initials}
            </li>
          ))}
      </ul>
      <span className="absolute" style={{ left: COLUMNS.role - 1 }}>
        <Chip tone="bg" className="w-[74px]">
          <span className="sr-only">Moje role: </span>{workspace.myRole ?? "Vlastník"}
        </Chip>
      </span>
      <Link
        href={href}
        className={clsx(
          "ml-auto flex h-[42px] items-center gap-[10px] rounded-[10px] px-[7px] text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-nowrap text-primary transition-colors duration-200 hover:bg-hint",
          FOCUS,
        )}
      >
        {workspace.current ? "Do kalendáře" : "Otevřít"}
        <span className="sr-only">{workspace.name}</span>
        <NextIcon size={18} />
      </Link>
    </li>
  );
}

/** "P01 / Pracovní prostory": every client or market the user belongs to. */
/** `setupQuery` carries the choices of a workspace just set up (P02–P04) to its detail. */
export function WorkspaceList({ workspaces, setupQuery, live = false }: { workspaces: Workspace[]; setupQuery?: string; live?: boolean }) {
  return (
    <div className="mx-auto w-[1160px] pt-[67px]">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[36px] leading-[49px] font-extrabold tracking-[-0.045em] whitespace-nowrap text-ink">Pracovní prostory</h1>
          <p className="mt-[7px] text-[17px] leading-[23px] font-medium tracking-[-0.01em] text-muted">
            Mezi klienty a zeměmi přepínáš pod jedním účtem. Vidíš jen své prostory.
          </p>
        </div>
        <WsButton href={NEW_WORKSPACE} tone="primary" width={182} icon={<PlusIcon size={18} />} className="mt-[25px]">
          Nový prostor
        </WsButton>
      </div>

      <div
        aria-hidden="true"
        className="relative mt-[11px] h-[34px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted [&>span]:absolute [&>span]:top-[6px]"
      >
        <span style={{ left: 25 }}>Prostor</span>
        <span style={{ left: COLUMNS.profiles }}>Sociální profily</span>
        <span style={{ left: COLUMNS.team }}>Tým</span>
        <span style={{ left: COLUMNS.role }}>Moje role</span>
      </div>
      <ul aria-label="Prostory" className="mt-3 flex flex-col gap-3">
        {workspaces.map((w) => (
          <WorkspaceRow key={w.id} workspace={w} query={w.id === "sever-polsko" ? setupQuery : undefined} />
        ))}
      </ul>

      <div className="mt-[19px]">
        <InfoBanner>Nový prostor je soukromý. Profily i lidi vybereš zvlášť. Přístupy z jiných prostorů se sem nepřenášejí.</InfoBanner>
      </div>
      {/* The prototype's two shortcuts; the live list has "Nový prostor" and each row's link. */}
      {!live && (
        <div className="mt-[19px] flex justify-between">
          <WsButton href="/nastaveni/uzivatele" tone="outline" width={230}>
            Správa českého týmu
          </WsButton>
          <WsButton href={NEW_WORKSPACE} tone="outline" width={228}>
            Vyzkoušet vlastní údaje
          </WsButton>
        </div>
      )}
    </div>
  );
}
