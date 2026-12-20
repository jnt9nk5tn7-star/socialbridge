import clsx from "clsx";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { NETWORKS, type Network } from "@/lib/domain";
import type { AccountStatus } from "@/lib/domain-settings";
import { FOCUS } from "@/components/settings/parts";

/** Pages of "Sítě a účty" (S01–S20). */
export const ACCOUNTS = "/nastaveni/site";
export const CONNECT = `${ACCOUNTS}/pripojit`;
export const accountHref = (network: string, page = "") => (page ? `${ACCOUNTS}/${network}/${page}` : `${ACCOUNTS}/${network}`);

/**
 * "Cesta nastavením" breadcrumb above a 33 px title, with the actions on the right
 * ("Nastavení / Sítě a účty"). The last crumb is the current page in terracotta.
 */
export function TrailHeader({
  trail,
  title,
  subtitle,
  actions,
  actionsTop = 42,
}: {
  trail: { label: string; href?: string }[];
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  actionsTop?: number;
}) {
  return (
    <div className="relative mt-[19px]">
      <nav aria-label="Cesta" className="flex h-[26px] items-center gap-3 text-[14px] leading-[19px] tracking-[-0.01em] whitespace-nowrap">
        {trail.map((crumb, i) => (
          <Fragment key={crumb.label}>
            {i > 0 && <span className="font-medium text-muted">/</span>}
            {crumb.href ? (
              <Link href={crumb.href} className={clsx("rounded font-semibold text-muted transition-colors duration-200 hover:text-ink", FOCUS)}>
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold whitespace-pre text-primary">
                {crumb.label}
              </span>
            )}
          </Fragment>
        ))}
      </nav>
      <h1 className="mt-[17px] text-[33px] leading-[45px] font-bold tracking-[-0.038em] whitespace-nowrap text-ink">{title}</h1>
      {subtitle && <p className="mt-[5px] pl-px text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-pre text-muted">{subtitle}</p>}
      {actions && (
        <div className="absolute right-0 flex items-center gap-[13px]" style={{ top: actionsTop }}>
          {actions}
        </div>
      )}
    </div>
  );
}

const STATUS: Record<AccountStatus, { label: string; className: string; width: number }> = {
  connected: { label: "Připojeno", className: "bg-mint text-green", width: 112 },
  renew: { label: "Obnovit přístup", className: "bg-sand text-amber", width: 151 },
  paused: { label: "Pozastaveno", className: "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]", width: 135 },
};

/** 28 px status chip with a 7 px dot ("Připojeno", "Obnovit přístup", "Pozastaveno"). */
export function AccountStatusChip({ status, className, width }: { status: AccountStatus; className?: string; width?: number }) {
  const s = STATUS[status];
  return (
    <span
      className={clsx("inline-flex h-7 items-center justify-center gap-[7px] rounded-[9px] text-[13px] leading-[18px] font-bold tracking-[-0.005em] whitespace-nowrap", s.className, className)}
      style={{ width: width ?? s.width }}
    >
      <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />
      {s.label}
    </span>
  );
}

/** Reads a network from a route segment or query value. */
export function asNetwork(value: unknown): Network | undefined {
  return (NETWORKS as readonly string[]).includes(value as string) ? (value as Network) : undefined;
}

/** Query of the connecting flow: the chosen profile and, from S07 on, the access. */
export function connectHref(network: Network, page: "" | "opravneni" | "hotovo", query: { profil?: string; rozsah?: string } = {}) {
  const search = new URLSearchParams(Object.entries(query).filter(([, v]) => v) as [string, string][]).toString();
  const path = page ? `${CONNECT}/${network}/${page}` : `${CONNECT}/${network}`;
  return search ? `${path}?${search}` : path;
}

/** The network's sign-in for a workspace; the network sends the user back to `back` (?connect= or ?connected=). */
export function connectStart(network: Network, workspaceId: string, back: string) {
  return `/api/connections/${network}/start?${new URLSearchParams({ workspace: workspaceId, redirect: back })}`;
}
