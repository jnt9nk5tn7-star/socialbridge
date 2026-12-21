import type { ReactNode } from "react";
import { LayersIcon, PencilIcon, PlusIcon } from "@/components/icons";
import type { Workspace } from "@/lib/domain-settings";
import { Chip, CodeTile, InfoBanner, NETWORK_NAME, NEW_WORKSPACE, ProfileIcon, WORKSPACES, WsButton } from "./parts";

function Panel({ title, text, action, children }: { title: string; text: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex h-[503px] w-[568px] flex-col gap-[18px] rounded-[24px] border border-line bg-paper p-[27px]">
      <div className="flex h-[49px] items-center justify-between">
        <h2 className="text-[24px] leading-[33px] font-bold tracking-[-0.03em] text-ink">{title}</h2>
        {action}
      </div>
      <p className="text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-muted">{text}</p>
      <ul className="flex flex-col gap-[18px]">{children}</ul>
    </section>
  );
}

function Row({ icon, title, detail, chip, gap }: { icon: ReactNode; title: string; detail: string; chip: ReactNode; gap: number }) {
  return (
    <li className="flex h-[83px] items-center rounded-[14px] bg-bg px-4" style={{ gap }}>
      {icon}
      <div className="min-w-0 tracking-[-0.01em] whitespace-nowrap" style={{ width: gap === 15 ? 288 : 267 }}>
        <p className="truncate text-[18px] leading-[25px] font-bold text-ink">{title}</p>
        <p className="mt-1 text-[15px] leading-[21px] font-medium text-muted">{detail}</p>
      </div>
      {chip}
    </li>
  );
}

/**
 * "P05 / Sever Polsko", "P06 / Sever Slovensko", "P07 / Ateliér Lipa": the workspace's
 * profiles and people. A workspace just set up (P05) can still change both lists.
 */
export function WorkspaceDetail({
  workspace,
  setupQuery,
  openHref,
}: {
  workspace: Workspace;
  setupQuery?: string;
  /** A real workspace: switches the app to it ("Otevřít prostor") instead of the prototype's sample. */
  openHref?: string;
}) {
  const editable = setupQuery !== undefined;
  const list = editable ? `${WORKSPACES}?novy=1&${setupQuery}` : WORKSPACES;
  return (
    <div className="mx-auto flex w-[1160px] flex-col gap-[27px] pt-[67px]">
      <div className="flex h-[94px] items-center justify-between">
        <div className="flex items-center gap-5">
          <CodeTile code={workspace.code} tone={workspace.tone} size={72} radius={22} textClassName="text-[26px] leading-[36px] tracking-[-0.03em]" />
          <div>
            <h1 className="text-[36px] leading-[49px] font-extrabold tracking-[-0.045em] whitespace-nowrap text-ink">{workspace.name}</h1>
            <p className="mt-[5px] text-[17px] leading-[23px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
              {`${workspace.country}  ·  ${workspace.city}     /     Jen pro pozvané`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-[13px]">
          <WsButton href={list} tone="outline" width={183}>
            Přepnout prostor
          </WsButton>
          {editable ? (
            <WsButton href={`${NEW_WORKSPACE}?${setupQuery}`} tone="primary" width={192} icon={<PencilIcon size={18} />}>
              Upravit prostor
            </WsButton>
          ) : (
            <WsButton href={openHref ?? "/plan"} tone="primary" width={192} icon={<LayersIcon size={18} />}>
              {openHref ? "Otevřít prostor" : "Živá ukázka"}
            </WsButton>
          )}
        </div>
      </div>

      <div className="flex h-[503px] gap-6">
        <Panel
          title="Sociální profily"
          text="V kalendáři se zobrazí jen zde přidané profily."
          action={
            editable && (
              <WsButton href={`${NEW_WORKSPACE}/profily?${setupQuery}`} tone="outline" width={166} height={43} icon={<PlusIcon size={18} />}>
                Vybrat profily
              </WsButton>
            )
          }
        >
          {workspace.profiles.map((p) => (
            <Row
              key={`${p.network}-${p.name}`}
              gap={15}
              icon={<ProfileIcon network={p.network} size={39} />}
              title={p.name}
              detail={NETWORK_NAME[p.network]}
              chip={
                <Chip tone="mint" className="w-[84px]">
                  Připojeno
                </Chip>
              }
            />
          ))}
        </Panel>
        <Panel
          title="Lidé a role"
          text="Dokud člověk pozvánku nepřijme, nemá přístup."
          action={
            editable && (
              <WsButton href={`${NEW_WORKSPACE}/lide?${setupQuery}`} tone="outline" width={167} height={43} icon={<PencilIcon size={18} />}>
                Upravit výběr
              </WsButton>
            )
          }
        >
          {workspace.members.map((m) => (
            <Row
              key={m.name}
              gap={13}
              icon={<CodeTile code={m.initials} tone={m.tone} size={39} radius={12} textClassName="text-[14px] leading-[19px] tracking-[-0.01em]" />}
              title={m.name}
              detail={m.role}
              chip={
                m.status === "active" ? (
                  <Chip tone="mint" className="w-[67px]">
                    Aktivní
                  </Chip>
                ) : (
                  <Chip tone="sand" className="w-[117px]">
                    Pozvánka čeká
                  </Chip>
                )
              }
            />
          ))}
        </Panel>
      </div>

      <InfoBanner>Členové mají přístup pouze k tomuto prostoru. Pro práci s další zemí nebo klientem potřebují samostatnou pozvánku.</InfoBanner>

      <div className="flex h-[55px] items-center justify-between">
        <WsButton href={list} tone="outline" width={206} icon={<LayersIcon size={18} />}>
          Všechny prostory
        </WsButton>
        <WsButton
          href={openHref ? `${openHref}?dalsi=${encodeURIComponent("/nastaveni/uzivatele")}` : "/nastaveni/uzivatele"}
          tone="primary"
          width={303}
        >
          {openHref ? "Spravovat lidi a role" : "Vyzkoušet správu v prohlížeči"}
        </WsButton>
      </div>
    </div>
  );
}
