import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { Btn } from "@/components/settings/parts";
import { accountHref } from "./parts";

/**
 * "Obnovit přístup k TikToku" on S01, and "Spojení v pořádku" once the access is renewed
 * (S10 → ?obnoveno=tiktok).
 */
export function AccessBanner({ renewed }: { renewed: boolean }) {
  return (
    <div className={`relative mt-[27px] h-[87px] rounded-[15px] ${renewed ? "bg-mint" : "bg-sand"}`}>
      <NetworkBadge network="tiktok" size={39} className="absolute top-6 left-5" />
      <p className="absolute top-[15px] left-[76px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] whitespace-nowrap text-ink">
        {renewed ? "Přístup k TikToku je obnovený" : "TikTok potřebuje obnovit přístup"}
      </p>
      <p className="absolute top-[44px] left-[76px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-nowrap text-text">
        {renewed
          ? "Profil @sever.outdoor je připojený. Časy naplánovaných videí zůstávají stejné."
          : "Do obnovení spojení nemůžeme vydat video „Po práci na stěnu“ dnes v 17:30."}
      </p>
      <Btn
        href={renewed ? "/plan" : accountHref("tiktok", "obnovit")}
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
