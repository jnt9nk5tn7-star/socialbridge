import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TickCircleIcon } from "@/components/icons";
import { RightIcon, SendIcon } from "@/components/settings/icons";
import { Btn, INVITE_PENDING, InviteReviewPage, NextStep, StepButtons, draftInvitation, invitationFrom, inviteHref } from "@/components/settings/invite";
import { settingsSource } from "@/components/settings/source";
import { getPendingInvitation } from "@/lib/data";

async function Sent({ searchParams }: { searchParams: PageProps<"/nastaveni/uzivatele/pozvat/odeslano">["searchParams"] }) {
  const [query, source] = await Promise.all([searchParams, settingsSource()]);
  let invitation = invitationFrom(query);
  let pendingHref = inviteHref(INVITE_PENDING, invitation);
  let text = `${invitation.firstName} je v seznamu uživatelů označená jako čekající. Odtud můžeš pozvánku znovu odeslat nebo ji zrušit.`;
  if (!source.demo) {
    const stored = await getPendingInvitation(source.workspaceId, typeof query.id === "string" ? query.id : "");
    if (!stored) notFound();
    invitation = draftInvitation(stored.name === stored.email ? "" : stored.name, stored.email, stored.role, stored.scope);
    pendingHref = `${INVITE_PENDING}?id=${stored.id}`;
    text = stored.emailed
      ? `${invitation.firstName} je v seznamu uživatelů ${stored.feminine ? "označená" : "označený"} jako čekající. Odtud můžeš pozvánku znovu odeslat nebo ji zrušit.`
      : `Adresa ${stored.email} už v Social Bridge účet má. Přístup se přidá při ${stored.feminine ? "jejím" : "jeho"} příštím přihlášení.`;
  }
  return (
    <InviteReviewPage
      title="Pozvánka je připravená"
      invitation={invitation}
      brand={source.brand.name}
      live={!source.demo}
      state="pending"
      step={
        <NextStep tone="mint" icon={<TickCircleIcon size={26} />} title="Čekáme na přijetí" text={text}>
          <StepButtons>
            <Btn href="/nastaveni/uzivatele" tone="primary" height={50} icon={<RightIcon />}>
              Zobrazit uživatele
            </Btn>
            <Btn href={pendingHref} tone="outline" height={47} icon={<SendIcon size={17} />}>
              Spravovat pozvánku
            </Btn>
          </StepButtons>
        </NextStep>
      }
    />
  );
}

/** "N14 / Potvrzení pozvánky" (Figma 24:2875). */
export default function InviteSentPage({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvat/odeslano">) {
  return (
    <Suspense>
      <Sent searchParams={searchParams} />
    </Suspense>
  );
}
