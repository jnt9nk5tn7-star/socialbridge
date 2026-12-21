import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelInvitation } from "@/app/(app)/nastaveni/actions";
import { ActionButton } from "@/components/settings/ActionButton";
import { BackIcon, InfoIcon } from "@/components/settings/icons";
import { Btn, INVITE_PENDING, InviteReviewPage, NextStep, StepButtons, draftInvitation } from "@/components/settings/invite";
import { settingsSource } from "@/components/settings/source";
import { getPendingInvitation } from "@/lib/data";
import { demoInvitation } from "@/lib/demo-settings";

async function Cancel({ searchParams }: { searchParams: PageProps<"/nastaveni/uzivatele/pozvanka/zrusit">["searchParams"] }) {
  const [query, source] = await Promise.all([searchParams, settingsSource()]);
  const stored = source.demo ? null : await getPendingInvitation(source.workspaceId, typeof query.id === "string" ? query.id : "");
  if (!source.demo && !stored) notFound();
  const invitation = stored ? draftInvitation(stored.name === stored.email ? "" : stored.name, stored.email, stored.role, stored.scope) : demoInvitation;
  return (
    <InviteReviewPage
      title="Zrušit pozvánku?"
      invitation={invitation}
      brand={source.brand.name}
      live={!source.demo}
      state="pending"
      step={
        <NextStep
          tone="hint"
          danger
          icon={<InfoIcon size={26} />}
          title="Odkaz přestane fungovat"
          text={
            stored
              ? "Pokud budeš chtít tuto adresu přizvat později, vytvoříš novou pozvánku. Ostatním členům se přístup nezmění."
              : `Pokud budeš chtít ${demoInvitation.firstNameAccusative} přidat později, vytvoříš novou pozvánku. Ostatním členům se přístup nezmění.`
          }
        >
          <StepButtons>
            {stored ? (
              <ActionButton action={cancelInvitation.bind(null, stored.id)} tone="danger" height={50}>
                Ano, zrušit pozvánku
              </ActionButton>
            ) : (
              <Btn href="/nastaveni/uzivatele" tone="danger" height={50}>
                Ano, zrušit pozvánku
              </Btn>
            )}
            <Btn href={stored ? `${INVITE_PENDING}?id=${stored.id}` : INVITE_PENDING} tone="outline" height={47} icon={<BackIcon />}>
              Ponechat pozvánku
            </Btn>
          </StepButtons>
        </NextStep>
      }
    />
  );
}

/** "N13 / Zrušit pozvánku" (Figma 24:2874). */
export default function CancelInvitePage({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvanka/zrusit">) {
  return (
    <Suspense>
      <Cancel searchParams={searchParams} />
    </Suspense>
  );
}
