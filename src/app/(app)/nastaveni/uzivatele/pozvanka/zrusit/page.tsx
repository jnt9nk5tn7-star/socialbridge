import { BackIcon, InfoIcon } from "@/components/settings/icons";
import { Btn, INVITE_PENDING, InviteReviewPage, NextStep, StepButtons } from "@/components/settings/invite";
import { demoInvitation } from "@/lib/demo-settings";

/** "N13 / Zrušit pozvánku" (Figma 24:2874). */
export default function CancelInvitePage() {
  return (
    <InviteReviewPage
      title="Zrušit pozvánku?"
      invitation={demoInvitation}
      state="pending"
      step={
        <NextStep
          tone="hint"
          danger
          icon={<InfoIcon size={26} />}
          title="Odkaz přestane fungovat"
          text={`Pokud budeš chtít ${demoInvitation.firstNameAccusative} přidat později, vytvoříš novou pozvánku. Ostatním členům se přístup nezmění.`}
        >
          <StepButtons>
            <Btn href="/nastaveni/uzivatele" tone="danger" height={50}>
              Ano, zrušit pozvánku
            </Btn>
            <Btn href={INVITE_PENDING} tone="outline" height={47} icon={<BackIcon />}>
              Ponechat pozvánku
            </Btn>
          </StepButtons>
        </NextStep>
      }
    />
  );
}
