import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn, Card } from "@/components/settings/parts";
import { NETWORK_LABEL } from "@/lib/domain";
import type { SocialAccount } from "@/lib/domain-settings";
import { AccountStatusChip, CONNECT, accountHref } from "./parts";

const ROWS = (account: SocialAccount, connectedBy: string, timezone: string) => [
  { label: "Značka", value: account.brand },
  { label: "Správce propojení", value: connectedBy },
  { label: "Oprávnění", value: account.access },
  { label: "Časové pásmo", value: timezone.replace(", ", "   /   ") },
];

/**
 * "S11–S14 / Nastavení sítě": the main profile of a network, its connection details and
 * the publishing switch (pause, resume, or renew access for TikTok).
 */
export function AccountSettings({
  account,
  connectedBy,
  timezone,
  blocked = "Bez něj nemůžeme v 17:30 vydat video „Po práci na stěnu“.",
  manager = true,
}: {
  account: SocialAccount;
  connectedBy: string;
  timezone: string;
  /** What waits for the renewal. */
  blocked?: string;
  /** Only the owner and admins renew, pause or add profiles; others see the state. */
  manager?: boolean;
}) {
  const { network, status } = account;
  const publishing =
    status === "renew"
      ? {
          title: "Je potřeba obnovit přístup",
          text: `${NETWORK_LABEL[network]} čeká na nové potvrzení účtu. ${blocked}`,
          action: { label: "Obnovit přístup", href: accountHref(network, "obnovit"), tone: "primary" as const },
        }
      : status === "paused"
        ? {
            title: "Vydávání je pozastavené",
            text: "Časy v kalendáři zůstanou zachované. Než začneš znovu publikovat, zkontroluj termíny, které mezitím uplynuly.",
            action: { label: "Obnovit publikaci", href: accountHref(network, "obnovit-publikaci"), tone: "primary" as const },
          }
        : {
            title: "Automatické vydání je aktivní",
            text: "Při mimořádné situaci můžeš pozastavit vydávání na tomto profilu. Příprava obsahu i přehled výsledků zůstanou dostupné.",
            action: { label: "Pozastavit publikaci", href: accountHref(network, "pozastavit"), tone: "danger-soft" as const },
          };

  return (
    <div className="mt-[27px] flex gap-[22px]">
      <Card className="relative h-[698px] min-w-0 flex-1">
        <NetworkBadge network={network} size={61} className="absolute top-[29px] left-7" />
        <h2 className="absolute top-7 left-[109px] text-[23px] leading-[32px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{account.handle}</h2>
        <p className="absolute top-[67px] left-[109px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
          {`${NETWORK_LABEL[network]}   /   Hlavní profil`}
        </p>
        <AccountStatusChip status={status} width={status === "connected" ? 119 : status === "renew" ? 157 : 138} className="absolute top-[41px] right-[29px]" />
        <dl className="absolute top-[128px] left-7 right-7">
          {ROWS(account, connectedBy, timezone).map((row) => (
            <div key={row.label} className="flex h-[70px] items-center border-t border-line first:h-[78px] first:pt-2 last:border-b">
              <dt className="w-[273px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">{row.label}</dt>
              <dd className="text-[16px] leading-[22px] font-bold tracking-[-0.01em] whitespace-pre text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
        <h3 className="absolute top-[474px] left-7 text-[19px] leading-[26px] font-bold tracking-[-0.023em] text-ink">Přístup týmu</h3>
        <p className="absolute top-[521px] left-7 right-7 text-[16px] leading-[25px] font-medium tracking-[-0.01em] text-text">
          O tom, kdo může příspěvky připravovat, schvalovat nebo publikovat, rozhoduje role člena týmu.
        </p>
        <Btn href="/nastaveni/uzivatele" tone="soft" height={47} width={250} className="absolute top-[608px] left-7">
          <span className="font-bold whitespace-pre">{"Spravovat uživatele  →"}</span>
        </Btn>
      </Card>

      <Card className="relative h-[698px] flex-1">
        <h2 className="absolute top-[27px] left-[25px] text-[21px] leading-[29px] font-bold tracking-[-0.023em] text-ink">Publikace</h2>
        <h3 className="absolute top-[88px] left-[25px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">{publishing.title}</h3>
        <p className="absolute top-[132px] left-[25px] w-[442px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">{publishing.text}</p>
        {manager ? (
          <Btn href={publishing.action.href} tone={publishing.action.tone} height={47} width={449} className="absolute top-[282px] left-[25px]">
            <span className="font-bold">{publishing.action.label}</span>
          </Btn>
        ) : (
          <p className="absolute top-[282px] left-[25px] w-[449px] rounded-[12px] bg-sand px-4 py-3 text-[14px] leading-[20px] font-semibold text-amber">
            Publikaci a připojení profilu mění vlastník nebo správce prostoru.
          </p>
        )}
        <div className="absolute top-[386px] left-[25px] h-px w-[449px] bg-line" />
        <h3 className="absolute top-[423px] left-[25px] text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">Další možnosti</h3>
        <p className="absolute top-[474px] left-[25px] w-[433px] text-[15px] leading-[23px] font-medium tracking-[-0.01em] text-text">
          Pro stejnou značku můžeš mít více profilů na jedné síti. Každý účet má vlastní nastavení přístupu.
        </p>
        {manager && (
          <Btn href={CONNECT} tone="outline-bold" height={48} width={449} className="absolute top-[605px] left-[25px]">
            Otevřít výběr sítí
          </Btn>
        )}
      </Card>
    </div>
  );
}
