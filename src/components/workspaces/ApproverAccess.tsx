import { ArrowLeftIcon } from "@/components/icons";
import { Chip, CodeTile, WsButton } from "./parts";

const PERMISSIONS = [
  { title: "Obsah a připomínky", text: "Čte návrhy příspěvků, komentuje je a vrací k úpravě.", allowed: true },
  { title: "Schvalování", text: "Může schválit každou verzi příspěvku zvlášť.", allowed: true },
  { title: "Vydání a nastavení", text: "Nemůže publikovat, přidávat profily ani zvát další lidi.", allowed: false },
  { title: "Ostatní klienti a země", text: "Sever Česko, Sever Slovensko a Ateliér Lipa zůstávají skryté.", allowed: false },
];

/** "P08 / Přístup schvalovatele": what Anna gets with an invitation to the new workspace. */
export function ApproverAccess({ workspaceName, back }: { workspaceName: string; back: string }) {
  return (
    <div className="pt-[43px]">
      <section
        aria-labelledby="approver-name"
        className="mx-auto flex h-[734px] w-[908px] flex-col rounded-[24px] border border-line bg-paper px-[44px] pt-[47px]"
      >
        <div className="flex h-16 items-center gap-5">
          <CodeTile code="AK" tone="lilac" size={64} radius={20} textClassName="text-[22px] leading-[30px] tracking-[-0.02em]" />
          <div className="w-[492px]">
            <h1 id="approver-name" className="text-[29px] leading-[40px] font-extrabold tracking-[-0.045em] whitespace-nowrap text-ink">
              Anna Kowalska
            </h1>
            <p className="mt-[5px] text-[17px] leading-[23px] font-medium tracking-[-0.01em] text-muted">anna@example.com</p>
          </div>
          <Chip tone="lilac" className="w-[104px]">
            Schvalovatel
          </Chip>
        </div>
        <p className="mt-[33px] flex h-[60px] items-center gap-[13px] rounded-[14px] bg-bg px-[17px] tracking-[-0.01em]">
          <span className="text-[17px] leading-[23px] font-medium text-muted">Pozvánka platí jen pro</span>
          <span className="text-[18px] leading-[25px] font-bold text-ink">{workspaceName}</span>
        </p>
        <ul aria-label="Oprávnění" className="mt-[33px] flex flex-col gap-[41px]">
          {PERMISSIONS.map((p) => (
            <li key={p.title} className="flex h-12 items-center">
              <div className="w-[668px] tracking-[-0.01em]">
                <p className="text-[18px] leading-[25px] font-bold text-ink">{p.title}</p>
                <p className="mt-[2px] text-[15px] leading-[21px] font-medium text-muted">{p.text}</p>
              </div>
              {p.allowed ? (
                <Chip tone="mint" className="w-[80px]">
                  Povoleno
                </Chip>
              ) : (
                <Chip tone="muted" className="w-[103px]">
                  Bez přístupu
                </Chip>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-[38px] flex justify-between">
          <WsButton href={back} tone="outline" width={210} icon={<ArrowLeftIcon size={18} />}>
            Zpět k výběru lidí
          </WsButton>
          <WsButton href="/nastaveni/uzivatele/role" tone="primary" width={224}>
            Vyzkoušet další role
          </WsButton>
        </div>
      </section>
    </div>
  );
}
