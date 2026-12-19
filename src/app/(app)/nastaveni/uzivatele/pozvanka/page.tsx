import { SendIcon } from "@/components/settings/icons";
import { INVITE_CANCEL, InviteReviewPage, NextStep } from "@/components/settings/invite";
import { RemindInvite } from "@/components/settings/RemindInvite";
import { demoInvitation } from "@/lib/demo-settings";

/** "N05 / Odeslaná pozvánka" (Figma 24:2866). */
export default function PendingInvitePage() {
  return (
    <InviteReviewPage
      title="Čekající pozvánka"
      invitation={demoInvitation}
      state="pending"
      step={
        <NextStep
          tone="hint"
          icon={<SendIcon size={26} />}
          title={`${demoInvitation.firstName} dosud neodpověděla`}
          text="Můžeš pozvánku znovu odeslat nebo zrušit. Předchozí odkaz po opětovném odeslání přestane platit."
        >
          <RemindInvite cancelHref={INVITE_CANCEL} />
        </NextStep>
      }
    />
  );
}
