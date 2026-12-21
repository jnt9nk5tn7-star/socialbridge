import { Suspense } from "react";
import { PencilIcon, PlusIcon } from "@/components/icons";
import { networkList } from "@/components/settings/format";
import {
  ChatIcon,
  CompareIcon,
  FileIcon,
  InfoIcon,
  SendIcon,
} from "@/components/settings/icons";
import {
  Btn,
  Card,
  Chip,
  Initials,
  PageHeader,
  SettingsTabs,
} from "@/components/settings/parts";
import Link from "next/link";
import { FOCUS } from "@/components/settings/parts";
import { BrandSubtitle } from "@/components/settings/BrandSubtitle";
import { getInvitations, getTeam, settingsSource } from "@/components/settings/source";
import { ROLE_LABEL, type TeamMember } from "@/lib/domain-settings";

/**
 * "N02 / Uživatelé" (Figma 24:2863). After "Pozastavit přístup" (N08) the member comes back
 * paused (?pozastaven=klara) and "Upravit" leads to "Obnovit přístup" (N09).
 */
export default function UsersPage({
  searchParams,
}: PageProps<"/nastaveni/uzivatele">) {
  return (
    <>
      <PageHeader
        title="Uživatelé a role"
        subtitle={<BrandSubtitle text="Přístup kolegů k obsahu a účtům značky" />}
        back="/nastaveni"
        actionsTop={9}
        actions={
          <>
            <Btn
              href="/nastaveni/uzivatele/role"
              tone="outline"
              height={43}
              width={197}
              icon={<CompareIcon />}
            >
              Porovnat role
            </Btn>
            <Suspense>
              <InviteButton />
            </Suspense>
          </>
        }
      />
      <SettingsTabs active="uzivatele" />

      <Card className="mt-[30px] px-[22px] pt-[18px] pb-[22px]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="h-[36px] align-top text-[14px] leading-[19px] font-semibold tracking-[-0.01em] text-muted">
              <th className="w-[380px] pl-px font-semibold">Člen týmu</th>
              <th className="w-[221px] font-semibold">Role</th>
              <th className="w-[292px] font-semibold">Rozsah přístupu</th>
              <th className="font-semibold">Stav</th>
              <th>
                <span className="sr-only">Akce</span>
              </th>
            </tr>
          </thead>
          <Suspense>
            {searchParams.then((q) => (
              <Rows
                paused={
                  typeof q.pozastaven === "string" ? q.pozastaven : undefined
                }
              />
            ))}
          </Suspense>
        </table>
        <Suspense>
          <Invitations />
        </Suspense>
      </Card>

      <div className="mt-5 flex h-[93px] items-center rounded-[16px] bg-hint pr-[28px] pl-[23px]">
        <InfoIcon className="shrink-0 text-primary" />
        <p className="ml-4 flex-1 text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-text">
          Role určuje, co může člověk dělat. Rozsah přístupu vybírá profily, pro
          které tato role platí.
        </p>
        <Btn
          href="/nastaveni/uzivatele/role"
          tone="outline"
          height={43}
          width={164}
          icon={<FileIcon />}
        >
          Porovnat role
        </Btn>
      </div>
    </>
  );
}

async function Invitations() {
  const invitations = await getInvitations();
  if (!invitations.length) {
    return (
      <div className="mt-[9px] flex h-[69px] items-center gap-3 rounded-[13px] bg-well px-[17px] text-muted">
        <SendIcon />
        <span className="text-[15px] leading-[21px] font-semibold tracking-[-0.01em]">
          Žádné nevyřízené pozvánky
        </span>
      </div>
    );
  }
  return (
    <ul className="mt-[9px] flex flex-col gap-2">
      {invitations.map((inv) => (
        <li key={inv.id}>
          <Link
            href={`/nastaveni/uzivatele/pozvanka?id=${inv.id}`}
            className={`flex h-[69px] items-center gap-3 rounded-[13px] bg-well px-[17px] text-muted transition-colors duration-200 hover:bg-hint ${FOCUS}`}
          >
            <SendIcon />
            <span className="text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-ink">{inv.name}</span>
            <span className="text-[14px] leading-[19px] font-medium tracking-[-0.01em]">{inv.email}</span>
            <span className="ml-auto flex items-center gap-4">
              <Chip tone="sand">Čeká na přijetí</Chip>
              <span className="text-[14px] leading-[19px] font-bold tracking-[-0.01em] whitespace-pre text-primary">{"Spravovat  →"}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Rows({ paused }: { paused?: string }) {
  const [team, source] = await Promise.all([getTeam(), settingsSource()]);
  const isPaused = (m: TeamMember) => (source.demo ? paused === m.id : m.status === "paused");
  const canEdit = (m: TeamMember) => source.manager && !("owner" in m && m.owner);
  return (
    <tbody>
      {team.map((m) => (
        <tr key={m.id} className="h-[92px] border-t border-line">
          <td>
            <div className="flex items-center gap-[15px] pl-px">
              <Initials initials={m.initials} tone={m.tone} />
              <div className="flex flex-col gap-[5px] pt-px">
                <span className="text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">
                  {m.name}
                </span>
                <span className="text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">
                  {m.email}
                </span>
              </div>
            </div>
          </td>
          <td className="text-[16px] leading-[22px] font-semibold tracking-[-0.01em] text-ink">
            {"owner" in m && m.owner ? "Vlastník" : ROLE_LABEL[m.role]}
          </td>
          <td className="text-[16px] leading-[22px] font-medium tracking-[-0.01em] text-text">
            {networkList(m.networks)}
          </td>
          <td>
            {isPaused(m) ? (
              <Chip tone="danger">Pozastaveno</Chip>
            ) : (
              <Chip tone="mint">Aktivní</Chip>
            )}
          </td>
          <td className="pr-[7px] text-right">
            {m.isMe ? (
              <Btn
                href="/nastaveni/upozorneni"
                tone="ghost"
                height={40}
                width={170}
                style={{ marginRight: -3 }}
                icon={<ChatIcon />}
              >
                Moje upozornění
              </Btn>
            ) : canEdit(m) && (
              <Btn
                href={
                  isPaused(m)
                    ? `/nastaveni/uzivatele/${m.id}/obnovit`
                    : `/nastaveni/uzivatele/${m.id}`
                }
                tone="outline"
                height={40}
                width={146}
                icon={<PencilIcon size={17} />}
              >
                Upravit
              </Btn>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

/** "Pozvat uživatele": only the owner and admins invite. */
async function InviteButton() {
  if (!(await settingsSource()).manager) return null;
  return (
    <Btn href="/nastaveni/uzivatele/pozvat" tone="primary" height={43} width={198} icon={<PlusIcon size={17} />}>
      Pozvat uživatele
    </Btn>
  );
}
