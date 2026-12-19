"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthHeading, ButtonLink, Field, InfoRow, Notice, PasswordField, PromptLink, SubmitButton } from "./ui";
import { authClient, authErrorText, MIN_PASSWORD, NOT_CONFIGURED } from "./supabase";

/** 12 / Zapomenuté heslo → 13 / Obnovení hesla v e-mailu. */
export function ForgotPasswordFlow() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    setPending(true);
    const { error: resetError } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/nove-heslo`,
    });
    setPending(false);
    if (resetError) return setError(authErrorText(resetError));
    setSent(true);
  }

  if (sent) {
    return (
      <div className="xl:pb-[176px]">
        <AuthHeading title="Odkaz k obnovení">
          Pokud k adrese existuje účet, poslali jsme na ni odkaz pro nastavení nového hesla. Najdete ho ve své schránce.
        </AuthHeading>
        {/* What the e-mail looks like, so people know what to look for. */}
        <div aria-label="Náhled e-mailu" className="mt-8 rounded-[18px] border border-line bg-paper px-5 pt-[22px] pb-5 xl:mt-[42px]">
          <p className="flex items-center gap-[14px] border-b border-line pb-[22px] text-[15px] leading-[21px] tracking-[-0.01em]">
            <span className="font-bold text-ink">Social Bridge</span>
            <span className="font-medium text-muted">/&nbsp;&nbsp;Obnovení hesla</span>
          </p>
          <p className="mt-6 truncate text-[16px] leading-[22px] font-bold tracking-[-0.01em] text-ink">Pro {email.trim()}</p>
          <p className="mt-4 text-[15px] leading-6 font-medium tracking-[-0.01em] text-web-body xl:text-[16px]">
            Pokračujte kliknutím na odkaz a nastavte si nové přihlašovací heslo.
          </p>
          <span
            aria-hidden="true"
            className="mt-[14px] flex h-12 items-center justify-center gap-2 rounded-[12px] bg-primary text-[15px] leading-5 font-bold text-on-primary"
          >
            <ArrowRight className="size-4" strokeWidth={2.4} />
            Nastavit nové heslo
          </span>
        </div>
        <PromptLink prompt="Potřebujete nový odkaz?" onClick={() => setSent(false)} className="mt-7 xl:mt-[26px]">
          Zkusit znovu
        </PromptLink>
        <PromptLink href="/prihlaseni" className="mt-3 xl:mt-[19px]">
          Zpět k přihlášení
        </PromptLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="xl:pb-[122px]">
      <AuthHeading title="Obnovení hesla">
        Použijte e-mail, pod kterým máte účet v Social Bridge. Pošleme vám odkaz pro nastavení nového hesla.
      </AuthHeading>
      <Field
        label="E-mail účtu"
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-6 xl:mt-[52px]"
      />
      {error && (
        <Notice tone="error" className="mt-5">
          {error}
        </Notice>
      )}
      <SubmitButton pending={pending} pendingLabel="Odesílám…" className="mt-[30px] xl:mt-[38px]">
        Poslat odkaz pro obnovení
      </SubmitButton>
      <InfoRow className="mt-[11px] xl:mt-[21px]">Odkaz v e-mailu platí jednu hodinu.</InfoRow>
      <PromptLink prompt="Vzpomněli jste si?" href="/prihlaseni" className="mt-5 xl:mt-[39px]">
        Zpět k přihlášení
      </PromptLink>
    </form>
  );
}

/** 14 / Nastavit nové heslo → 15 / Heslo změněno. Reached from the e-mail link via /auth/callback. */
export function NewPasswordFlow() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [noSession, setNoSession] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const client = authClient();
    if (!client) return;
    let active = true;
    client.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (data.user) setEmail(data.user.email ?? null);
      else setNoSession(true);
    });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) return setError(`Heslo musí mít alespoň ${MIN_PASSWORD} znaků.`);
    if (password !== repeat) return setError("Hesla se neshodují. Zadejte prosím dvakrát stejné heslo.");
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    setPending(true);
    const { error: updateError } = await client.auth.updateUser({ password });
    if (updateError) {
      setPending(false);
      return setError(authErrorText(updateError));
    }
    // The design sends people to sign in again with the new password.
    await client.auth.signOut();
    setPending(false);
    setDone(true);
  }

  async function cancel() {
    await authClient()?.auth.signOut();
    router.push("/prihlaseni");
  }

  if (done) {
    return (
      <div className="xl:pb-[160px]">
        <AuthHeading title="Heslo je změněné">Obnova účtu je hotová. Teď se můžete znovu přihlásit.</AuthHeading>
        <Notice tone="success" className="mt-8 xl:mt-[46px]">
          Účet {email ?? ""} je připravený.
        </Notice>
        <ButtonLink href="/prihlaseni" className="mt-8 xl:mt-[47px]">
          Přejít k přihlášení
        </ButtonLink>
        <PromptLink href="/" className="mt-5 xl:mt-[38px]">
          Zpět na úvodní stránku
        </PromptLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="xl:pb-[60px]">
      <AuthHeading title="Nastavte si nové heslo">
        {email ? `Obnovujete přístup k účtu ${email}.` : "Zvolte nové heslo ke svému účtu."}
      </AuthHeading>
      {noSession && (
        <Notice tone="error" className="mt-6">
          Odkaz pro obnovení vypršel nebo už byl použitý. Vyžádejte si prosím nový na stránce Zapomenuté heslo.
        </Notice>
      )}
      <PasswordField
        label="Nové heslo"
        name="password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-6 xl:mt-[30px]"
      />
      <PasswordField
        label="Zopakujte heslo"
        name="repeat"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        value={repeat}
        onChange={(e) => setRepeat(e.target.value)}
        className="mt-7 xl:mt-[26px]"
      />
      {error && (
        <Notice tone="error" className="mt-5">
          {error}
        </Notice>
      )}
      <SubmitButton pending={pending} pendingLabel="Ukládám…" className="mt-[30px] xl:mt-[34px]">
        Uložit nové heslo
      </SubmitButton>
      <InfoRow className="mt-[11px]">Heslo musí mít alespoň {MIN_PASSWORD} znaků.</InfoRow>
      {noSession ? (
        <PromptLink href="/zapomenute-heslo" className="mt-5 xl:mt-[19px]">
          Vyžádat nový odkaz
        </PromptLink>
      ) : (
        <PromptLink onClick={cancel} className="mt-5 xl:mt-[19px]">
          Zrušit a přejít k přihlášení
        </PromptLink>
      )}
    </form>
  );
}
