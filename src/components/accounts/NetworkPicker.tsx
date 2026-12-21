import clsx from "clsx";
import Link from "next/link";
import { NetworkBadge } from "@/components/ui/NetworkBadge";
import { FOCUS } from "@/components/settings/parts";
import { NETWORK_LABEL, NETWORKS, type Network } from "@/lib/domain";
import type { ProfileCandidate } from "@/lib/domain-settings";
import { CONNECT, accountHref } from "./parts";

const KIND: Record<Network, string> = {
  instagram: "Firemní profil",
  facebook: "Stránka",
  linkedin: "Firemní stránka",
  tiktok: "Profil značky",
};

/**
 * "Dostupné sítě" of S02: a 386 × 199 card per network. A network just connected in this
 * flow shows the new profile and leads to its "Správa účtu" (S17).
 */
export function NetworkPicker({
  connected,
  startHref,
}: {
  connected?: { network: Network; profile: Pick<ProfileCandidate, "id" | "name"> };
  /** Live app: the network's sign-in (an API route, so a plain link). Demo: the profile list. */
  startHref?: (network: Network) => string;
}) {
  return (
    <div className="mt-[39px] grid grid-cols-[386px_386px] gap-x-[15px] gap-y-[17px]">
      {NETWORKS.map((network) => {
        const done = network === connected?.network;
        const href = done ? `${accountHref(network, "ucet")}?profil=${connected.profile.id}` : (startHref?.(network) ?? `${CONNECT}/${network}`);
        const Anchor = !done && startHref ? "a" : Link;
        return (
          <Anchor
            key={network}
            href={href}
            className={clsx(
              "group relative h-[199px] rounded-[15px] border border-line transition-colors duration-200",
              done ? "bg-bg" : "bg-paper hover:border-[var(--choice-border)]",
              FOCUS,
            )}
          >
            <NetworkBadge network={network} size={44} className="absolute top-[19px] left-[18px]" />
            <span className="absolute top-[87px] left-[19px] text-[20px] leading-[27px] font-bold tracking-[-0.023em] text-ink">{NETWORK_LABEL[network]}</span>
            <span className="absolute top-[131px] left-[19px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">
              {done ? connected.profile.name : KIND[network]}
            </span>
            {done ? (
              <span className="absolute top-[26px] left-[259px] text-[14px] leading-[19px] font-bold tracking-[-0.01em] whitespace-pre text-primary">{"Spravovat  →"}</span>
            ) : (
              <span
                aria-hidden="true"
                className="absolute top-[18px] left-[315px] flex h-[45px] w-[47px] items-center justify-center rounded-[12px] bg-hint text-[23px] leading-[32px] font-semibold text-primary transition-[filter] duration-200 group-hover:brightness-[0.97]"
              >
                +
              </span>
            )}
          </Anchor>
        );
      })}
    </div>
  );
}
