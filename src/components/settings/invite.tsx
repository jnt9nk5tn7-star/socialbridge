import type { ReactNode } from "react";
import { ClockIcon } from "@/components/icons";
import { INVITE_SCOPES, ROLE_LABEL, ROLES, type Invitation, type InviteScope, type Role, type Tone } from "@/lib/domain-settings";
import { demoInvitation } from "@/lib/demo-settings";
import { networkList } from "./format";
import { Btn, Card, Chip, Initials, PageHeader, SettingsTabs, TONE } from "./parts";

export const INVITE = "/nastaveni/uzivatele/pozvat";
export const INVITE_REVIEW = "/nastaveni/uzivatele/pozvat/kontrola";
export const INVITE_SENT = "/nastaveni/uzivatele/pozvat/odeslano";
export const INVITE_PENDING = "/nastaveni/uzivatele/pozvanka";
export const INVITE_CANCEL = "/nastaveni/uzivatele/pozvanka/zrusit";

type Query = Record<string, string | string[] | undefined>;

/** "ES" from "Eva Slámová", the first letter of the address without a name. */
function initialsOf(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (email[0] ?? "?").toUpperCase();
}

/** An invitation being written: the name and address the person typed (live app). */
export function draftInvitation(name: string, email: string, role: Role, scope: InviteScope): Invitation {
  const first = name.trim().split(/\s+/)[0] || email;
  return { name: name.trim() || email, firstName: first, firstNameAccusative: first, email, initials: initialsOf(name, email), role, scope };
}

/**
 * The invitation as the form left it (?role=author&profily=meta, live also &jmeno=&email=), the
 * demo one by default.
 */
export function invitationFrom(query: Query, live = false): Invitation {
  const role = typeof query.role === "string" && (ROLES as readonly string[]).includes(query.role) ? (query.role as Role) : demoInvitation.role;
  const scope =
    typeof query.profily === "string" && query.profily in INVITE_SCOPES ? (query.profily as InviteScope) : live ? "vse" : demoInvitation.scope;
  if (!live) return { ...demoInvitation, role, scope };
  const text = (v: Query[string]) => (typeof v === "string" ? v : "");
  return draftInvitation(text(query.jmeno), text(query.email), role, scope);
}

export function inviteHref(base: string, invitation: Pick<Invitation, "role" | "scope"> & { name?: string; email?: string }, live = false) {
  const q = new URLSearchParams({ role: invitation.role, profily: invitation.scope });
  if (live) {
    if (invitation.name && invitation.name !== invitation.email) q.set("jmeno", invitation.name);
    if (invitation.email) q.set("email", invitation.email);
  }
  return `${base}?${q}`;
}

export function scopeLabel(scope: InviteScope) {
  return networkList([...INVITE_SCOPES[scope]]);
}

/** Name and address of the invited person (54 px initials, 19 px name). */
export function InviteeHeader({ person }: { person: { name: string; email: string; initials: string; tone?: Tone } }) {
  const invitation = person;
  return (
    <div className="flex items-center gap-[18px]">
      <Initials initials={invitation.initials} tone={person.tone ?? "hint"} size={54} textClassName="text-[19px] leading-[26px] tracking-[-0.023em]" />
      <div className="flex flex-col gap-[3px] self-start">
        <span className="text-[19px] leading-[26px] font-bold tracking-[-0.023em] whitespace-nowrap text-ink">{invitation.name}</span>
        <span className="text-[15px] leading-[21px] font-medium tracking-[-0.01em] whitespace-nowrap text-muted">{invitation.email}</span>
      </div>
    </div>
  );
}

/** "Role / Autor", "Profily / Instagram a Facebook", "Značka / Sever Outdoor". */
export function AccessFields({ invitation, brand }: { invitation: Pick<Invitation, "role" | "scope">; brand: string }) {
  const rows = [
    ["Role", ROLE_LABEL[invitation.role]],
    ["Profily", scopeLabel(invitation.scope)],
    ["Značka", brand],
  ];
  return (
    <dl className="flex flex-col gap-8 whitespace-nowrap">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-[6px]">
          <dt className="text-[14px] leading-[19px] font-medium tracking-[-0.01em] text-muted">{label}</dt>
          <dd className="text-[18px] leading-[25px] font-bold tracking-[-0.023em] text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const STATE_CHIP = {
  ready: { tone: "sand" as Tone, label: "Připravená ke kontrole" },
  pending: { tone: "sand" as Tone, label: "Čeká na přijetí" },
};

/** N04, N05, N13, N14: the invitation on the left, the next step on the right. */
export function InviteReviewPage({
  title,
  invitation,
  state,
  step,
  brand,
  live = false,
}: {
  title: string;
  invitation: Invitation;
  state: keyof typeof STATE_CHIP;
  step: ReactNode;
  brand: string;
  live?: boolean;
}) {
  const chip = STATE_CHIP[state];
  return (
    <>
      <PageHeader
        title={title}
        subtitle={`${brand}    /    ${live ? (state === "ready" ? "Pozvánka e-mailem" : "Pozvánka odeslaná e-mailem") : "Ukázková pozvánka bez odeslání e-mailu"}`}
        back="/nastaveni/uzivatele"
      />
      <SettingsTabs active="uzivatele" />
      <div className="mt-[30px] flex gap-5">
        <Card className="h-[637px] w-[759px] shrink-0 px-[22px] pt-6">
          <div className="pl-[3px]">
            <InviteeHeader person={invitation} />
          </div>
          <div aria-hidden="true" className="mt-6 ml-[3px] h-px w-[705px] bg-line" />
          <div className="mt-[39px]">
            <AccessFields invitation={invitation} brand={brand} />
          </div>
          <div aria-hidden="true" className="mt-[41px] h-px bg-line" />
          <p className="mt-[33px] text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">Stav pozvánky</p>
          <Chip tone={chip.tone} className="mt-[17px]" icon={<ClockIcon />}>
            {chip.label}
          </Chip>
          <p className="mt-[43px] text-[16px] leading-[25px] font-medium tracking-[-0.01em] text-text">
            Přístup získá {invitation.firstName} až po přijetí pozvánky.
          </p>
        </Card>
        <Card className="relative h-[637px] flex-1 px-6 pt-[26px]">{step}</Card>
      </div>
    </>
  );
}

/** Right card of the review pages: status tile, 24 px title, text, two buttons at the bottom. */
export function NextStep({
  tone,
  danger,
  icon,
  title,
  text,
  children,
}: {
  tone: Tone;
  danger?: boolean;
  icon: ReactNode;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <>
      <span
        className={`flex size-14 items-center justify-center rounded-[17px] ${danger ? "bg-[var(--state-changes-bg)] text-[var(--state-changes-fg)]" : TONE[tone]}`}
      >{icon}</span>
      <h2 className="mt-[29px] text-[24px] leading-[33px] font-bold tracking-[-0.023em] text-ink">{title}</h2>
      <p className="mt-7 w-[500px] text-[17px] leading-[27px] font-medium tracking-[-0.01em] text-text">{text}</p>
      {children}
    </>
  );
}

export { Btn };

/** The two buttons at the bottom of the right card (50 px and 47 px, 20 px apart). */
export function StepButtons({ children }: { children: ReactNode }) {
  return <div className="absolute top-[472px] left-6 flex w-[513px] flex-col gap-5">{children}</div>;
}

/** The profile choice that matches a member's networks (none = all profiles). */
export function scopeOf(networks: readonly string[]): InviteScope {
  if (networks.length === 0) return "vse";
  return networks.includes("linkedin") ? "linkedin" : "meta";
}
