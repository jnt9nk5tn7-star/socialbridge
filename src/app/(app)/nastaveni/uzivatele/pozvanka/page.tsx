import { notFound } from "next/navigation";
import { Suspense } from "react";
import { remindInvitation } from "@/app/(app)/nastaveni/actions";
import { SendIcon } from "@/components/settings/icons";
import { INVITE_CANCEL, InviteReviewPage, NextStep, draftInvitation } from "@/components/settings/invite";
import { RemindInvite } from "@/components/settings/RemindInvite";
import { settingsSource } from "@/components/settings/source";
import { getPendingInvitation } from "@/lib/data";
import { demoInvitation } from "@/lib/demo-settings";

async function Pending({ searchParams }: { searchParams: PageProps<"/nastaveni/uzivatele/pozvanka">["searchParams"] }) {
  const [query, source] = await Promise.all([searchParams, settingsSource()]);
  if (source.demo) {
    return (
      <InviteReviewPage
        title="Čekající pozvánka"
        invitation={demoInvitation}
        brand={source.brand.name}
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
  const stored = await getPendingInvitation(source.workspaceId, typeof query.id === "string" ? query.id : "");
  if (!stored) notFound();
  const invitation = draftInvitation(stored.name === stored.email ? "" : stored.name, stored.email, stored.role, stored.scope);
  return (
    <InviteReviewPage
      title="Čekající pozvánka"
      invitation={invitation}
      brand={source.brand.name}
      live
      state="pending"
      step={
        <NextStep
          tone="hint"
          icon={<SendIcon size={26} />}
          title={`${invitation.firstName} dosud ${stored.feminine ? "neodpověděla" : "neodpověděl"}`}
          text="Můžeš pozvánku znovu odeslat nebo zrušit. Předchozí odkaz po opětovném odeslání přestane platit."
        >
          <RemindInvite cancelHref={`${INVITE_CANCEL}?id=${stored.id}`} remind={source.manager ? remindInvitation.bind(null, stored.id) : undefined} />
        </NextStep>
      }
    />
  );
}

/** "N05 / Odeslaná pozvánka" (Figma 24:2866). */
export default function PendingInvitePage({ searchParams }: PageProps<"/nastaveni/uzivatele/pozvanka">) {
  return (
    <Suspense>
      <Pending searchParams={searchParams} />
    </Suspense>
  );
}
