"use client";

import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthHeading, ButtonLink, CodeInput, Field, InfoRow, Notice, PasswordField, PromptLink, SubmitButton } from "./ui";
import { authClient, authErrorText, MIN_PASSWORD, NOT_CONFIGURED } from "./supabase";

type Step = "form" | "verify" | "wrong-code" | "new-code" | "done";

/**
 * Registration with an emailed six-digit code:
 * 11 / Registrace → 16 / Ověřit e-mail (19 Chybný kód, 19b Nový kód) → 17 / Účet založen.
 */
export function RegisterFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function register(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) return setError(`Heslo musí mít alespoň ${MIN_PASSWORD} znaků.`);
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    setPending(true);
    const { data, error: signUpError } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/plan`,
      },
    });
    setPending(false);
    if (signUpError) return setError(authErrorText(signUpError));
    // With e-mail confirmation turned off the user is signed in right away.
    if (data.session) return setStep("done");
    setCode("");
    setStep("verify");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (code.length !== 6) return setError("Doplňte prosím všech šest číslic.");
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    setPending(true);
    const { error: verifyError } = await client.auth.verifyOtp({ email: email.trim(), token: code, type: "signup" });
    setPending(false);
    if (verifyError) {
      if (verifyError.code === "otp_expired" || verifyError.status === 403) return setStep("wrong-code");
      return setError(authErrorText(verifyError));
    }
    router.refresh();
    setStep("done");
  }

  async function resend() {
    setError(null);
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    const { error: resendError } = await client.auth.resend({ type: "signup", email: email.trim() });
    if (resendError) return setError(authErrorText(resendError));
    setCode("");
    setStep("new-code");
  }

  function edit() {
    setError(null);
    setStep("form");
  }

  if (step === "done") {
    return (
      <div className="xl:pb-[68px]">
        <AuthHeading title="Účet je založený">
          Registrace proběhla úspěšně. E-mail {email.trim() || "účtu"} je ověřený.
        </AuthHeading>
        <div className="mt-8 rounded-2xl border border-line bg-paper px-5 pt-[22px] pb-7 xl:mt-[45px] xl:h-[162px]">
          <p className="flex items-center gap-[10px] text-[17px] leading-[23px] font-bold tracking-[-0.01em] text-ink">
            <CircleCheck aria-hidden="true" className="size-5 text-web-green" strokeWidth={1.8} />
            Účet bez předplatného
          </p>
          <p className="mt-4 text-[15px] leading-6 font-medium tracking-[-0.01em] text-web-body xl:mt-5 xl:text-[16px]">
            Roční předplatné si můžete domluvit podle potřeb svého týmu. Registrací jste si nic neobjednali.
          </p>
        </div>
        <ButtonLink href="/poptavka" className="mt-7 xl:mt-[38px]">
          Požádat o individuální nabídku
        </ButtonLink>
        <ButtonLink href="/plan" variant="outline" className="mt-[14px] xl:mt-[18px]">
          Prohlédnout si produkt
        </ButtonLink>
        <PromptLink href="/" className="mt-6 xl:mt-10">
          Vrátit se na web
        </PromptLink>
      </div>
    );
  }

  if (step === "verify" || step === "wrong-code" || step === "new-code") {
    const wrong = step === "wrong-code";
    const fresh = step === "new-code";
    return (
      <form onSubmit={verify} className="xl:pb-[33px]">
        <AuthHeading title={wrong ? "Kód není správný" : fresh ? "Nový kód je připraven" : "Ověřte svůj e-mail"}>
          Na adresu {email.trim()} jsme poslali šestimístný kód. Opište ho sem.
        </AuthHeading>
        <div className="mt-8 xl:mt-[50px]">
          <CodeInput
            value={code}
            onChange={(v) => {
              setCode(v);
              if (wrong) setStep("verify");
            }}
            invalid={wrong}
          />
        </div>
        {error ? (
          <Notice tone="error" className="mt-6 xl:mt-8">
            {error}
          </Notice>
        ) : wrong ? (
          <Notice tone="error" className="mt-6 xl:mt-8">
            Zkontrolujte poslední číslici nebo si vyžádejte nový kód.
          </Notice>
        ) : fresh ? (
          <Notice tone="success" className="mt-6 py-[17px] text-[14px] font-semibold xl:mt-8 xl:py-[18px] xl:pl-[15px]">
            Předchozí kód už neplatí. Použijte nový kód.
          </Notice>
        ) : (
          <Notice tone="note" className="mt-6 xl:mt-8">
            Kód platí hodinu. Pokud e-mail nevidíte, podívejte se i do spamu.
          </Notice>
        )}
        <SubmitButton pending={pending} pendingLabel="Ověřuji…" className="mt-6 xl:mt-9">
          {wrong ? "Zkusit ověření znovu" : "Ověřit e-mail a založit účet"}
        </SubmitButton>
        {fresh ? (
          <PromptLink onClick={edit} className="mt-4 xl:mt-[17px]">
            Zpět k registraci
          </PromptLink>
        ) : (
          <>
            <PromptLink prompt={wrong ? "Nefunguje původní kód?" : "Kód nedorazil?"} onClick={resend} className="mt-4 xl:mt-[17px]">
              Poslat nový kód
            </PromptLink>
            <PromptLink onClick={edit} className="mt-8 xl:mt-[69px]">
              Upravit registrační údaje
            </PromptLink>
          </>
        )}
      </form>
    );
  }

  return (
    <form onSubmit={register} className="xl:pb-[52px]">
      <AuthHeading title="Vytvořte si účet">
        Registrací nevzniká objednávka. Roční předplatné řešíme samostatně v individuální nabídce.
      </AuthHeading>
      <Field
        label="Jméno a příjmení"
        name="name"
        autoComplete="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mt-6 xl:mt-[30px]"
      />
      <Field
        label="Pracovní e-mail"
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-5 xl:mt-[14px]"
      />
      <PasswordField
        label="Heslo"
        name="password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mt-5 xl:mt-[14px]"
      />
      {error && (
        <Notice tone="error" className="mt-5">
          {error}
        </Notice>
      )}
      <SubmitButton pending={pending} pendingLabel="Zakládám účet…" className="mt-[30px] xl:mt-[34px]">
        Pokračovat k ověření
      </SubmitButton>
      <InfoRow className="mt-[11px]">Na e-mail vám pošleme šestimístný ověřovací kód.</InfoRow>
      <PromptLink prompt="Už máte účet?" href="/prihlaseni" className="mt-5 xl:mt-[19px]">
        Přihlaste se
      </PromptLink>
    </form>
  );
}
