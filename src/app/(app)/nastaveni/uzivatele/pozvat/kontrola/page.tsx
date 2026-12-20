import { redirect } from "next/navigation";
import { Suspense } from "react";
import { sendInvitation } from "@/app/(app)/nastaveni/actions";
import { PencilIcon } from "@/components/icons";
import { ActionButton } from "@/components/settings/ActionButton";
import { SendIcon } from "@/components/settings/icons";
import { Btn, INVITE, INVITE_SENT, InviteReviewPage, NextStep, StepButtons, invitationFrom, inviteHref } from "@/components/settings/invite";
import { settingsSource } from "@/components/settings/source";

async function Review({ searchParams }: { searchParams: PageProps<"/nastaveni/uzivatele/pozvat/kontrola">["searchParams"] }) {
  const [query, source] = await Promise.all([searchParams, settingsSource()]);
  const live = !source.demo;
  const invitation = invitationFrom(query, live);
  if (live && !invitation.email) redirect(INVITE);
  return (
    <InviteReviewPage
      title="Kontrola pozvánky"
      invitation={invitation}
      brand={source.brand.name}
      live={live}
      state="ready"
      step={
        <NextStep
          tone="hint"
          icon={<SendIcon size={26} />}
          title="Vše připraveno?"
          text={
            live
              ? `Zkontroluj adresu a roli. Po odeslání dostane ${invitation.email} e-mail s odkazem do aplikace a v seznamu týmu se objeví čekající pozvánka.`
              : "Zkontroluj adresu a roli. Po potvrzení se v seznamu týmu objeví nová pozvánka se stavem čekající na přijetí."
          }
        >
          <StepButtons>
            {live ? (
              <ActionButton
                action={sendInvitation.bind(null, { name: invitation.name === invitation.email ? "" : invitation.name, email: invitation.email, role: invitation.role, scope: invitation.scope })}
                tone="primary"
                height={50}
                icon={<SendIcon size={17} />}
                pendingLabel="Odesílám…"
              >
                Odeslat pozvánku
              </ActionButton>
            ) : (
              <Btn href={inviteHref(INVITE_SENT, invitation)} tone="primary" height={50} icon={<SendIcon size={17} />}>
                Odeslat pozvánku
              </Btn>
            )}
            <Btn href={inviteHref(INVITE, invitation, live)} tone="outline" height={47} icon={<PencilIcon size={17} />}>
              Zpět k úpravám
            </Btn>
          </StepButtons>
        </NextStep>
      }
    />
  );
}

/** "N04 / Kontrola pozvánky" (Figma 24:2865). */
export default function InviteReviewRoute({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvat/kontrola">) {
  return (
    <Suspense>
      <Review searchParams={searchParams} />
    </Suspense>
  );
}
