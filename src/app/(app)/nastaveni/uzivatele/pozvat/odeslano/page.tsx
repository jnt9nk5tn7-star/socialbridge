import { Suspense } from "react";
import { TickCircleIcon } from "@/components/icons";
import { RightIcon, SendIcon } from "@/components/settings/icons";
import { Btn, INVITE_PENDING, InviteReviewPage, NextStep, StepButtons, invitationFrom, inviteHref } from "@/components/settings/invite";
import type { Invitation } from "@/lib/domain-settings";
import { demoInvitation } from "@/lib/demo-settings";

function Sent({ invitation }: { invitation: Invitation }) {
  return (
    <InviteReviewPage
      title="Pozvánka je připravená"
      invitation={invitation}
      state="pending"
      step={
        <NextStep
          tone="mint"
          icon={<TickCircleIcon size={26} />}
          title="Čekáme na přijetí"
          text={`${invitation.firstName} je v seznamu uživatelů označená jako čekající. Odtud můžeš pozvánku znovu odeslat nebo ji zrušit.`}
        >
          <StepButtons>
          <Btn href="/nastaveni/uzivatele" tone="primary" height={50} icon={<RightIcon />}>
            Zobrazit uživatele
          </Btn>
          <Btn href={inviteHref(INVITE_PENDING, invitation)} tone="outline" height={47} icon={<SendIcon size={17} />}>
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
    <Suspense fallback={<Sent invitation={demoInvitation} />}>
      {searchParams.then((query) => (
        <Sent invitation={invitationFrom(query)} />
      ))}
    </Suspense>
  );
}
