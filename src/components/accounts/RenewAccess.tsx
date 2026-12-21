import { notFound, redirect } from "next/navigation";
import { NETWORK_LOCATIVE } from "@/components/editor/routes";
import { mainAccount, postLabel, postTime, settingsSource, upcomingPost, whenText } from "@/components/settings/source";
import { confirmCandidates, pendingCandidates } from "@/lib/connectors/oauth";
import { createServiceClient } from "@/lib/supabase/service";
import { ACCOUNTS, accountHref, asNetwork, connectStart } from "./parts";
import { StatusFlow } from "./StatusFlow";

type Query = Record<string, string | string[] | undefined>;

/**
 * Back from the network's sign-in (?connect=<state>): reconnects the same profile. When the
 * network offered just one, the callback has already saved it.
 */
async function finishRenewal(network: string, externalId: string, query: Query, userId: string) {
  const state = typeof query.connect === "string" ? query.connect : null;
  if (!state) return;
  const service = createServiceClient();
  try {
    const pending = await pendingCandidates(service, state, userId);
    const same = pending.candidates.find((c) => c.network === network && c.externalId === externalId);
    if (!same) redirect(`${accountHref(network, "obnovit")}?chyba=jiny-profil`);
    await confirmCandidates(service, state, userId, [`${same.network}:${same.externalId}`]);
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    redirect(`${ACCOUNTS}?connect_error=auth_expired&network=${network}`);
  }
}

/** "S09 / Obnovení přístupu" and "S10 / Přístup obnoven". */
export async function RenewPage({ params, searchParams, renewed }: { params: Promise<{ sit: string }>; searchParams?: Promise<Query>; renewed: boolean }) {
  const network = asNetwork((await params).sit);
  if (!network) notFound();
  const [source, query] = await Promise.all([settingsSource(), searchParams ?? Promise.resolve({} as Query)]);
  let account = await mainAccount(network);
  if (!source.demo && renewed && account.externalId) {
    await finishRenewal(network, account.externalId, query, source.userId);
    account = { ...account, status: "connected" };
  }
  const post = await upcomingPost(account);
  const live = !source.demo;

  const box = post?.at
    ? { title: `${postLabel(post).replace(/^./, (c) => c.toUpperCase())}`, text: `${postTime(post.at).day}   /   ${postTime(post.at).time}` }
    : post
      ? { title: "Video „Po práci na stěnu“", text: "Út 15. 12.   /   17:30" }
      : { title: "Žádný příspěvek nečeká", text: "Na tento profil teď není nic naplánované." };
  const renewedText = !live
    ? "Původní publikace zůstávají ve frontě. Vydání schváleného videa je opět naplánované na dnešních 17:30."
    : post?.at
      ? `Původní publikace zůstávají ve frontě. ${postLabel(post).replace(/^./, (c) => c.toUpperCase())} vyjde ${whenText(post.at)}.`
      : "Původní publikace zůstávají ve frontě. Nové příspěvky můžeš na profil znovu plánovat.";
  const wrongProfile = query.chyba === "jiny-profil";

  return (
    <StatusFlow
      account={account}
      listHref={renewed ? (live ? ACCOUNTS : `${ACCOUNTS}?obnoveno=${network}`) : ACCOUNTS}
      crumb={renewed ? "Připojeno" : "Potvrzení profilu"}
      title={renewed ? "Přístup je obnovený" : `Obnovit přístup k ${NETWORK_LOCATIVE[network]}`}
      chip={renewed ? { label: "Připojeno", tone: "mint" } : { label: "Čeká na obnovení", tone: "sand" }}
      heading={renewed ? "Profil je připravený k vydání" : "Před vydáním ověř připojení"}
      text={
        renewed
          ? renewedText
          : wrongProfile
            ? `Přihlásil ses k jinému profilu. Při přihlášení vyber ${account.handle}.`
            : "Zkontroluj, že obnovuješ správný profil. Po potvrzení získá znovu přístup k publikaci a výsledkům."
      }
      box={{ ...box, tone: renewed ? "mint" : "sand" }}
      secondary={renewed ? { label: "Zobrazit účty", href: live ? ACCOUNTS : `${ACCOUNTS}?obnoveno=${network}` } : { label: "Zrušit", href: ACCOUNTS }}
      primary={
        renewed
          ? { label: "Otevřít plán", href: "/plan" }
          : live
            ? { label: "Obnovit přístup", href: connectStart(network, source.workspaceId, `${accountHref(network, "obnoveno")}`), native: true }
            : { label: "Obnovit přístup", href: accountHref(network, "obnoveno") }
      }
      stepsTitle="Průběh obnovení"
      steps={[
        { title: "Připojený účet", text: "Obnovuješ přístup pro původní profil. Nevznikne další záznam účtu." },
        { title: "Oprávnění", text: "Přístup k výsledkům a vydávání příspěvků má stejný rozsah jako dřív." },
        {
          title: "Ověření",
          text: live
            ? `Přihlásíš se přímo u ${NETWORK_LOCATIVE[network]} a potvrdíš přístup pro ${account.handle}.`
            : `V ukázce se k ${NETWORK_LOCATIVE[network]} nepřihlašuješ. Stav připojení se změní jen v prototypu.`,
        },
      ]}
    />
  );
}
