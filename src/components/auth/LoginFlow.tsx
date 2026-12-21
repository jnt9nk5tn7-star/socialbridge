"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthHeading, ButtonLink, Field, InfoRow, LabelLink, Notice, PasswordField, PromptLink, SubmitButton } from "./ui";
import { authClient, authErrorText, NOT_CONFIGURED } from "./supabase";

type SignedIn = { name: string; email: string };

function initials(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0]?.[0] ?? email[0] ?? "?").toUpperCase();
}

/** Where to go after signing in: a path on this site from ?next=, otherwise the calendar. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/plan";
}

/** 10 / Přihlášení and 18 / Přihlášení dokončeno. */
export function LoginFlow() {
  const router = useRouter();
  const [user, setUser] = useState<SignedIn | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Someone who is already signed in sees the confirmation right away.
  useEffect(() => {
    const client = authClient();
    if (!client) return;
    let active = true;
    client.auth.getUser().then(({ data }) => {
      if (active && data.user) {
        setUser({ name: String(data.user.user_metadata?.full_name ?? ""), email: data.user.email ?? "" });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    setPending(true);
    const { data, error: signInError } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError || !data.user) {
      setPending(false);
      return setError(authErrorText(signInError));
    }
    setPassword("");
    // Straight into the app: the page that sent here (?next=) or the calendar.
    // A full load, so the server sees the new session cookie instead of a
    // route the client router fetched while still signed out.
    window.location.assign(nextPath());
  }

  async function signOut() {
    await authClient()?.auth.signOut();
    router.push("/");
  }

  if (user) {
    return (
      <div className="xl:pb-[100px]">
        <AuthHeading title="Jste přihlášeni">Vítejte zpět v pracovním prostoru Social Bridge.</AuthHeading>
        <div className="mt-[43px] flex h-[92px] items-center gap-4 rounded-2xl border border-line bg-paper px-5 xl:mt-[73px] xl:h-[100px]">
          <span
            aria-hidden="true"
            className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-avatar text-[17px] font-bold text-on-avatar"
          >
            {initials(user.name, user.email)}
          </span>
          <span className="min-w-0">
            {user.name && <span className="block truncate text-[19px] leading-[25px] font-bold tracking-[-0.02em] text-ink">{user.name}</span>}
            <span className="block truncate text-[15px] leading-[21px] font-medium tracking-[-0.01em] text-muted">{user.email}</span>
          </span>
        </div>
        <ButtonLink href="/plan" className="mt-9 xl:mt-[45px]">
          Otevřít kalendář značky
        </ButtonLink>
        <InfoRow className="mt-[14px] xl:mt-[13px]">Na tomto zařízení zůstanete přihlášeni.</InfoRow>
        <PromptLink onClick={signOut} className="mt-6 xl:mt-[30px]">
          Odhlásit se a vrátit na web
        </PromptLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="xl:pb-[68px]">
      <AuthHeading title="Vítejte zpět">Přihlaste se ke svému pracovnímu prostoru.</AuthHeading>
      <Field
        label="E-mail"
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-[32px] xl:mt-[48px]"
      />
      <PasswordField
        label="Heslo"
        name="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        aside={<LabelLink href="/zapomenute-heslo">Zapomenuté heslo?</LabelLink>}
        className="mt-7 xl:mt-[26px]"
      />
      {error && (
        <Notice tone="error" className="mt-5">
          {error}
        </Notice>
      )}
      <SubmitButton pending={pending} pendingLabel="Přihlašuji…" className="mt-[30px] xl:mt-[39px]">
        Přihlásit se
      </SubmitButton>
      <InfoRow className="mt-[14px]">Po přihlášení pokračujete do kalendáře značky.</InfoRow>
      <PromptLink prompt="Ještě nemáte účet?" href="/registrace" className="mt-7 xl:mt-8">
        Zaregistrujte se
      </PromptLink>
    </form>
  );
}
