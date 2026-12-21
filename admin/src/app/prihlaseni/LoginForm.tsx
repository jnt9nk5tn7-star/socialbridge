"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { browserClient } from "@/lib/supabase-browser";

type Step = "credentials" | "mfa_loading" | "mfa_enroll" | "mfa_verify";

export function LoginForm({ initialStep, requireMfa }: { initialStep: "credentials" | "mfa"; requireMfa: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(initialStep === "mfa" ? "mfa_loading" : "credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function startMfa() {
    const client = browserClient();
    const { data, error: listError } = await client.auth.mfa.listFactors();
    if (listError) {
      setError(listError.message);
      setStep("credentials");
      return;
    }
    const verified = data.totp.find((f) => f.status === "verified");
    if (verified) {
      setFactorId(verified.id);
      setStep("mfa_verify");
      return;
    }
    // drop a half-finished enrollment, otherwise enroll() refuses a second one
    for (const f of data.all.filter((f) => f.factor_type === "totp" && f.status !== "verified")) {
      await client.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data: enrolled, error: enrollError } = await client.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Social Bridge Admin",
    });
    if (enrollError || !enrolled) {
      setError(enrollError?.message ?? "Nepodařilo se spustit dvoufázové ověření.");
      return;
    }
    setFactorId(enrolled.id);
    setQr(enrolled.totp.qr_code);
    setSecret(enrolled.totp.secret);
    setStep("mfa_enroll");
  }

  useEffect(() => {
    // already signed in with a password, only the second step is missing
    if (initialStep === "mfa") queueMicrotask(() => void startMfa());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function done() {
    router.replace("/");
    router.refresh();
  }

  async function onCredentials(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await browserClient().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) {
      setError(signInError.message === "Invalid login credentials" ? "Nesprávný e-mail nebo heslo." : signInError.message);
      return;
    }
    if (requireMfa) {
      setStep("mfa_loading");
      await startMfa();
    } else {
      done();
    }
  }

  async function onCode(e: FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError(null);
    const { error: verifyError } = await browserClient().auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (verifyError) {
      setError("Kód nesedí, zkus ho opsat znovu.");
      return;
    }
    done();
  }

  return (
    <div className="card">
      {step === "credentials" && (
        <form onSubmit={onCredentials}>
          <h2>Přihlášení do adminu</h2>
          <p className="muted">Stejný účet jako v aplikaci Social Bridge.</p>
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="password">Heslo</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p>
            <button type="submit" disabled={busy}>{busy ? "Přihlašuji…" : "Přihlásit"}</button>
          </p>
        </form>
      )}
      {step === "mfa_loading" && <p className="muted">Připravuji dvoufázové ověření…</p>}
      {(step === "mfa_enroll" || step === "mfa_verify") && (
        <form onSubmit={onCode}>
          <h2>Dvoufázové ověření</h2>
          {step === "mfa_enroll" ? (
            <>
              <p className="muted">
                Admin vyžaduje druhý krok přihlášení. Naskenuj kód v aplikaci pro ověřování (Google Authenticator,
                1Password, Authy…) a opiš šestimístný kód.
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr && <img className="qr" src={qr} alt="QR kód pro aplikaci na ověřování" />}
              {secret && (
                <p className="muted">
                  Nebo zadej klíč ručně: <code>{secret}</code>
                </p>
              )}
            </>
          ) : (
            <p className="muted">Opiš šestimístný kód z aplikace pro ověřování.</p>
          )}
          <label htmlFor="code">Kód</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <p>
            <button type="submit" disabled={busy}>{busy ? "Ověřuji…" : "Ověřit"}</button>
          </p>
        </form>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
