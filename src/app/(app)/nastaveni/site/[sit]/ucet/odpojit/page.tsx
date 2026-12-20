import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Disconnect } from "@/components/accounts/Disconnect";
import { asNetwork } from "@/components/accounts/parts";
import { addedAccount } from "@/lib/demo-settings";

async function Content({ params, searchParams }: PageProps<"/nastaveni/site/[sit]/ucet/odpojit">) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const { profil } = await searchParams;
  return <Disconnect account={addedAccount(network, typeof profil === "string" ? profil : undefined)} done={false} />;
}

/** "S18 / Potvrzení odpojení" (Figma 24:2893). */
export default function DisconnectPage(props: PageProps<"/nastaveni/site/[sit]/ucet/odpojit">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}
