import { NETWORK_LABEL, type Network } from "@/lib/domain";

/** "Instagram a Facebook", "Instagram, Facebook a LinkedIn"; no networks = all profiles. */
export function networkList(networks: Network[], all = "Všechny profily") {
  if (networks.length === 0) return all;
  const names = networks.map((n) => NETWORK_LABEL[n]);
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} a ${names[names.length - 1]}`;
}
