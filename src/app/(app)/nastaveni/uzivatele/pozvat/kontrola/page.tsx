import { Suspense } from "react";
import { PencilIcon } from "@/components/icons";
import { SendIcon } from "@/components/settings/icons";
import { Btn, INVITE, INVITE_SENT, InviteReviewPage, NextStep, StepButtons, invitationFrom, inviteHref } from "@/components/settings/invite";
import type { Invitation } from "@/lib/domain-settings";
import { demoInvitation } from "@/lib/demo-settings";

function Review({ invitation }: { invitation: Invitation }) {
  return (
    <InviteReviewPage
      title="Kontrola pozvánky"
      invitation={invitation}
      state="ready"
      step={
        <NextStep
          tone="hint"
          icon={<SendIcon size={26} />}
          title="Vše připraveno?"
          text="Zkontroluj adresu a roli. Po potvrzení se v seznamu týmu objeví nová pozvánka se stavem čekající na přijetí."
        >
          <StepButtons>
          <Btn href={inviteHref(INVITE_SENT, invitation)} tone="primary" height={50} icon={<SendIcon size={17} />}>
            Odeslat pozvánku
          </Btn>
          <Btn href={inviteHref(INVITE, invitation)} tone="outline" height={47} icon={<PencilIcon size={17} />}>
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
    <Suspense fallback={<Review invitation={demoInvitation} />}>
      {searchParams.then((query) => (
        <Review invitation={invitationFrom(query)} />
      ))}
    </Suspense>
  );
}
