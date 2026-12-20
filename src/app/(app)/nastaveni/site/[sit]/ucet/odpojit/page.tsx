import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Disconnect } from "@/components/accounts/Disconnect";
import { asNetwork } from "@/components/accounts/parts";
import { disconnectAccount } from "@/app/(app)/nastaveni/actions";
import { accountById, settingsSource } from "@/components/settings/source";
import { addedAccount } from "@/lib/demo-settings";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/[sit]/ucet/odpojit">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [{ profil }, source] = await Promise.all([searchParams, settingsSource()]);
  if (source.demo) return <Disconnect account={addedAccount(network, typeof profil === "string" ? profil : undefined)} done={false} />;
  const account = await accountById(typeof profil === "string" ? profil : undefined);
  if (!account || account.network !== network) notFound();
  return <Disconnect account={account} done={false} live disconnect={disconnectAccount.bind(null, network, account.id)} />;
}

/** "S18 / Potvrzení odpojení" (Figma 24:2893). */
export default function DisconnectPage(props: PageProps<"/nastaveni/site/[sit]/ucet/odpojit">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
