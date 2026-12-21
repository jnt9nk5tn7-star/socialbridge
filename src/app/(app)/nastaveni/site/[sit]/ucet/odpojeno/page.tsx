import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Disconnect } from "@/components/accounts/Disconnect";
import { asNetwork } from "@/components/accounts/parts";
import { accountById, settingsSource } from "@/components/settings/source";
import { addedAccount } from "@/lib/demo-settings";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/[sit]/ucet/odpojeno">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [{ profil }, source] = await Promise.all([searchParams, settingsSource()]);
  if (source.demo) return <Disconnect account={addedAccount(network, typeof profil === "string" ? profil : undefined)} done={true} />;
  const account = await accountById(typeof profil === "string" ? profil : undefined);
  if (!account || account.network !== network) notFound();
  return <Disconnect account={account} done={true} live />;
}

/** "S19 / Účet odpojen" (Figma 24:2894). */
export default function DisconnectedPage(props: PageProps<"/nastaveni/site/[sit]/ucet/odpojeno">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
