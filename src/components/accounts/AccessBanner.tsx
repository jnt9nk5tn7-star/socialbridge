import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn } from "@/components/settings/parts";
import { NETWORK_LABEL, type Network } from "@/lib/domain";
import { accountHref } from "./parts";

/** "k TikToku", "k Instagramu" */
const TO_NETWORK: Record<Network, string> = { instagram: "k Instagramu", facebook: "k Facebooku", linkedin: "k LinkedInu", tiktok: "k TikToku" };

/**
 * "Obnovit přístup k TikToku" on S01, and "Spojení v pořádku" once the access is renewed
 * (S10 → ?obnoveno=<síť>). `blocked` names what waits for the renewal; `handle` is the profile.
 */
export function AccessBanner({
  renewed,
  network = "tiktok",
  handle = "@sever.outdoor",
  blocked = "Do obnovení spojení nemůžeme vydat video „Po práci na stěnu“ dnes v 17:30.",
  keeps = "Časy naplánovaných videí zůstávají stejné.",
}: {
  renewed: boolean;
  network?: Network;
  handle?: string;
  blocked?: string;
  keeps?: string;
}) {
  return (
    <div className={`relative mt-[27px] h-[87px] rounded-[15px] ${renewed ? "bg-mint" : "bg-sand"}`}>
      <NetworkBadge network={network} size={39} className="absolute top-6 left-5" />
      <p className="absolute top-[15px] left-[76px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">
        {renewed ? `Přístup ${TO_NETWORK[network]} je obnovený` : `${NETWORK_LABEL[network]} potřebuje obnovit přístup`}
      </p>
      <p className="absolute top-[44px] left-[76px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-nowrap text-text">
        {renewed ? `Profil ${handle} je připojený. ${keeps}` : blocked}
      </p>
      <Btn
        href={renewed ? "/plan" : accountHref(network, "obnovit")}
        tone="outline-bold"
        height={45}
        width={190}
        className="absolute top-[21px] right-[22px]"
      >
        {renewed ? "Zobrazit plán" : "Obnovit přístup"}
      </Btn>
    </div>
  );
}
