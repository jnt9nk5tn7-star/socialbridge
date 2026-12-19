import { CheckIcon, TickCircleIcon } from "@/components/icons";
import { BackIcon, InfoIcon } from "@/components/settings/icons";
import { Btn, Card, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { ROLE_LABEL, type Role } from "@/lib/domain-settings";

const COLUMNS: Role[] = ["admin", "author", "analyst", "approver", "publisher"];

/** Which role may do what; columns follow COLUMNS. */
const PERMISSIONS: [string, boolean[]][] = [
  ["Číst plán a komentovat", [true, true, true, true, true]],
  ["Pracovat s výsledky a reporty", [true, false, true, false, true]],
  ["Připravit text a přiložit média", [true, true, false, false, true]],
  ["Odeslat návrh ke schválení", [true, true, false, false, true]],
  ["Schválit nebo vrátit návrh", [true, false, false, true, false]],
  ["Naplánovat schválenou verzi", [true, false, false, false, true]],
  ["Připojit a spravovat účty", [true, false, false, false, false]],
  ["Měnit role a přístupy lidí", [true, false, false, false, false]],
];

/** "N07 / Oprávnění podle role" (Figma 24:2868). */
export default function RolesPage() {
  return (
    <>
      <PageHeader
        title="Přehled oprávnění"
        subtitle="Oprávnění platí pouze pro profily vybrané u konkrétního člena."
        back="/nastaveni/uzivatele"
        actionsTop={8}
        actions={
          <Btn href="/nastaveni/uzivatele" tone="outline" width={211} icon={<BackIcon />}>
            Zpět k uživatelům
          </Btn>
        }
      />
      <SettingsTabs active="uzivatele" />

      <Card className="mt-[30px] h-[542px] px-[23px] pt-3">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="h-[53px] border-b border-line">
              <th className="w-[377px] pb-[2px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">Oprávnění</th>
              {COLUMNS.map((role) => (
                <th key={role} className="w-[183px] pb-[2px] text-center text-[15px] leading-[21px] font-bold tracking-[-0.01em] text-ink">
                  {ROLE_LABEL[role]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSIONS.map(([label, allowed], i) => (
              <tr key={label} className={i === PERMISSIONS.length - 1 ? "h-[58px]" : "h-[58px] border-b border-line"}>
                <th scope="row" className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-ink">
                  {label}
                </th>
                {allowed.map((yes, j) => (
                  <td key={COLUMNS[j]} className="text-center">
                    {yes ? (
                      <span className="inline-flex size-[29px] items-center justify-center rounded-[15px] bg-mint text-green">
                        <CheckIcon size={17} />
                        <span className="sr-only">Povoleno</span>
                      </span>
                    ) : (
                      <span className="inline-flex size-[29px] items-center justify-center text-[18px] leading-[25px] font-medium text-[var(--cal-week-label)]">
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">Bez přístupu</span>
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="mt-5 flex h-[82px] items-center rounded-[16px] bg-hint pr-[22px] pl-[22px]">
        <InfoIcon size={21} className="shrink-0 text-primary" />
        <p className="ml-[14px] flex-1 text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-text">
          Pokud se obsah po schválení vydá automaticky, rozhodnutí schvalovatele potvrdí i zadané termíny.
        </p>
        <Btn href="/nastaveni/publikovani" tone="outline" width={206} icon={<TickCircleIcon size={17} />}>
          Nastavit pravidla
        </Btn>
      </div>
    </>
  );
}
