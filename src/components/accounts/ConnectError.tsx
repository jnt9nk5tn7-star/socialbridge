import { NETWORK_LABEL, NETWORKS, type Network } from "@/lib/domain";

type Query = Record<string, string | string[] | undefined>;

const TEXT: Record<string, string> = {
  denied: "Přihlášení k síti bylo zrušené. Profil se nepřipojil.",
  not_configured: "Připojení k této síti zatím není nastavené na serveru.",
  auth_expired: "Přihlášení k síti vypršelo. Začni prosím znovu.",
  invalid_request: "Odkaz pro připojení neplatí. Začni prosím znovu.",
};

/** A failed connection coming back from the network's sign-in (?connect_error=…&network=…). */
export function ConnectError({ query }: { query: Query }) {
  const code = typeof query.connect_error === "string" ? query.connect_error : null;
  if (!code) return null;
  const network = (NETWORKS as readonly string[]).includes(query.network as string) ? (query.network as Network) : null;
  return (
    <p
      role="alert"
      className="mt-[27px] flex min-h-[60px] items-center rounded-[15px] bg-[var(--state-changes-bg)] px-5 text-[15px] leading-[21px] font-semibold tracking-[-0.01em] text-[var(--state-changes-fg)]"
    >
      {`${network ? `${NETWORK_LABEL[network]}: ` : ""}${TEXT[code] ?? "Profil se nepodařilo připojit. Zkus to prosím znovu."}`}
    </p>
  );
}
