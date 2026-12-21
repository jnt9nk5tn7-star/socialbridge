import Link from "next/link";
import type { ReactNode } from "react";
import { ChatIcon as ChatIcon14, FileIcon as FileIcon14, MountainIcon, PlusIcon, ClockIcon } from "@/components/icons";
import { CompareIcon, ChevronRightIcon, InfoIcon, LayersIcon, RightIcon } from "@/components/settings/icons";
import { Btn, Card, Chip, FOCUS, IconTile, Initials, PageHeader, SettingsTabs } from "@/components/settings/parts";
import { Suspense } from "react";
import { NETWORK_LABEL } from "@/lib/domain";
import type { Tone } from "@/lib/domain-settings";
import { getAccounts, getBrand, getTeam, settingsSource } from "@/components/settings/source";

const TILES: { title: string; text: string; href: string; tone: Tone; icon: ReactNode }[] = [
  {
    title: "Uživatelé a role",
    text: "Pozvi kolegy, nastav jejich role a urči, ke kterým profilům se dostanou.",
    href: "/nastaveni/uzivatele",
    tone: "hint",
    icon: <LayersIcon />,
  },
  {
    title: "Sociální sítě",
    text: "Připoj další profil, ověř stav spojení nebo obnov přístup k účtu.",
    href: "/nastaveni/site",
    tone: "mint",
    icon: <CompareIcon size={22} />,
  },
  {
    title: "Profil značky",
    text: "Vyber tón komunikace a způsob, jak oslovovat publikum značky.",
    href: "/nastaveni/profil-znacky",
    tone: "lilac",
    icon: <MountainIcon size={22} />,
  },
  {
    title: "Publikování",
    text: "Nastav schvalování, připomínky a doporučení pro nové příspěvky.",
    href: "/nastaveni/publikovani",
    tone: "sand",
    icon: <ClockIcon size={22} />,
  },
  {
    title: "Upozornění",
    text: "Vyber události, o kterých chceš vědět v aplikaci nebo e-mailem.",
    href: "/nastaveni/upozorneni",
    tone: "mint",
    icon: <ChatIcon14 size={22} />,
  },
  {
    title: "Přehled oprávnění",
    text: "Porovnej, kdo může obsah tvořit, schvalovat, publikovat a měřit.",
    href: "/nastaveni/uzivatele/role",
    tone: "hint",
    icon: <FileIcon14 size={22} />,
  },
];

/** "N01 / Nastavení" (Figma 24:2862). */
export default function SettingsPage() {
  return (
    <Suspense>
      <Overview />
    </Suspense>
  );
}

/** "4 sociální sítě", "1 sociální síť" */
function networksText(count: number) {
  if (count === 1) return "1 sociální síť";
  if (count >= 2 && count <= 4) return `${count} sociální sítě`;
  return `${count} sociálních sítí`;
}

async function Overview() {
  const [brand, team, accounts, { manager }] = await Promise.all([getBrand(), getTeam(), getAccounts(), settingsSource()]);
  const networks = new Set(accounts.map((a) => a.network)).size;
  const renew = accounts.find((a) => a.status === "renew");
  const status = renew
    ? { tone: "sand" as Tone, text: `${NETWORK_LABEL[renew.network]} potřebuje obnovu`, action: "Obnovit připojení", href: `/nastaveni/site/${renew.network}/obnovit` }
    : accounts.length
      ? { tone: "mint" as Tone, text: "Profily jsou připojené", action: "Spravovat profily", href: "/nastaveni/site" }
      : { tone: "sand" as Tone, text: "Zatím žádný profil", action: manager ? "Připojit profil" : "Sítě a účty", href: manager ? "/nastaveni/site/pripojit" : "/nastaveni/site" };
  return (
    <>
      <PageHeader
        title="Nastavení"
        subtitle={`${brand.name}   /   Pracovní prostor značky`}
        actions={
          // Only the owner and admins connect profiles and invite people.
          manager && (
            <>
              <Btn href="/nastaveni/site/pripojit" tone="outline" width={172} icon={<PlusIcon size={17} />}>
                Připojit profil
              </Btn>
              <Btn href="/nastaveni/uzivatele/pozvat" tone="primary" width={199} icon={<PlusIcon size={17} />}>
                Pozvat uživatele
              </Btn>
            </>
          )
        }
      />
      <SettingsTabs active="prehled" />

      <Card className="mt-[30px] flex h-[164px] items-start pr-[28px] pl-[22px]">
        <span className="mt-[27px] flex size-[106px] shrink-0 items-center justify-center rounded-[23px] bg-brand-tile text-[#ffb975]">
          <MountainIcon size={57} strokeWidth={1.54} />
        </span>
        <div className="mt-[38px] ml-[25px] w-[441px] shrink-0">
          <p className="truncate text-[25px] leading-[34px] font-bold tracking-[-0.023em] text-ink">{brand.name}</p>
          <p className="mt-[14px] pl-px text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">
            {`${brand.language}    /    ${brand.timezone}    /    ${networksText(networks)}`}
          </p>
        </div>

        <span aria-hidden="true" className="mt-[27px] h-[106px] w-px shrink-0 bg-line" />
        <div className="relative mt-[27px] h-[106px] w-[358px] shrink-0 pl-[31px]">
          <div className="mt-[15px] flex">
            {team.filter((m) => m.status === "active").slice(0, 4).map((m) => (
              <Initials key={m.id} initials={m.initials} tone={m.tone} size={41} className="-mr-1 last:mr-0" />
            ))}
          </div>
          <p className="mt-[14px] pl-px text-[14px] leading-[19px] font-semibold tracking-[-0.01em] text-muted">Tým značky</p>
          <Btn href="/nastaveni/uzivatele" tone="ghost" height={41} width={122} className="absolute top-[14px] left-[203px]" icon={<ChevronRightIcon size={17} />}>
            Uživatelé
          </Btn>
        </div>

        <span aria-hidden="true" className="mt-[27px] h-[106px] w-px shrink-0 bg-line" />
        <div className="relative mt-[24px] h-[113px] flex-1 pl-[23px]">
          <Chip tone={status.tone} className="mt-[10px]" icon={<InfoIcon size={14} />}>
            {status.text}
          </Chip>
          <Btn href={status.href} tone="ghost" height={42} width={178} className="absolute top-[52px] left-[16px]" icon={<RightIcon />}>
            {status.action}
          </Btn>
        </div>
      </Card>

      <ul className="mt-5 grid grid-cols-3 gap-x-[18px] gap-y-5">
        {TILES.map((tile) => (
          <li key={tile.title}>
            <Link
              href={tile.href}
              className={`group relative block h-[213px] rounded-[18px] border border-line bg-paper px-[21px] pt-5 transition-shadow duration-200 hover:shadow-[var(--shadow-card)] ${FOCUS}`}
            >
              <IconTile tone={tile.tone}>{tile.icon}</IconTile>
              <ChevronRightIcon className="absolute top-[31px] left-[386px] text-muted transition-transform duration-200 group-hover:translate-x-0.5" />
              <p className="mt-[19px] text-[21px] leading-[29px] font-bold tracking-[-0.023em] text-ink">{tile.title}</p>
              <p className="mt-3 w-[372px] text-[16px] leading-[24px] font-medium tracking-[-0.01em] text-text">{tile.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
