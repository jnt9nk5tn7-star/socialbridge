"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { acceptInvitations } from "@/app/(auth)/prijmout-pozvanku/actions";
import { AuthHeading, ButtonLink, Field, Notice, PasswordField, SubmitButton } from "@/components/auth/ui";
import { authClient, authErrorText, MIN_PASSWORD, NOT_CONFIGURED } from "@/components/auth/supabase";

type Stage = "checking" | "form" | "expired";

/**
 * The link of an invitation e-mail. Supabase sends it either with tokens in the URL fragment
 * (default e-mail template) or with ?token_hash=…&type=invite (template pointing here); both sign
 * the person in. Then they set their name and password and land in the workspace.
 */
export function AcceptInviteFlow() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("checking");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const client = authClient();
      if (!client) {
        setError(NOT_CONFIGURED);
        return setStage("expired");
      }
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const query = new URLSearchParams(window.location.search);
      const access = hash.get("access_token");
      const refresh = hash.get("refresh_token");
      if (access && refresh) {
        await client.auth.setSession({ access_token: access, refresh_token: refresh });
        window.history.replaceState(null, "", window.location.pathname);
      } else if (query.get("token_hash")) {
        await client.auth.verifyOtp({ type: "invite", token_hash: query.get("token_hash")! });
      }
      const { data } = await client.auth.getUser();
      if (!active) return;
      if (!data.user) return setStage("expired");
      setEmail(data.user.email ?? "");
      setName(String(data.user.user_metadata?.full_name ?? ""));
      setStage("form");
    })();
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) return setError(`Heslo musí mít alespoň ${MIN_PASSWORD} znaků.`);
    const client = authClient();
    if (!client) return setError(NOT_CONFIGURED);
    setPending(true);
    const { error: updateError } = await client.auth.updateUser({ password, data: { full_name: name.trim() } });
    if (updateError) {
      setPending(false);
      return setError(authErrorText(updateError));
    }
    const result = await acceptInvitations(name);
    if ("error" in result) {
      setPending(false);
      return setError(result.error);
    }
    router.push(result.workspaces ? "/plan" : "/prostory");
  }

  if (stage === "checking") {
    return <AuthHeading title="Otevírám pozvánku">Chvilku, ověřujeme odkaz z e-mailu.</AuthHeading>;
  }

  if (stage === "expired") {
    return (
      <div>
        <AuthHeading title="Odkaz už neplatí">
          Pozvánka vypršela nebo už byla použitá. Požádej správce týmu o novou, nebo se přihlas, pokud už účet máš.
        </AuthHeading>
        {error && (
          <Notice tone="error" className="mt-8">
            {error}
          </Notice>
        )}
        <ButtonLink href="/prihlaseni" className="mt-8 xl:mt-[47px]">
          Přejít k přihlášení
        </ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <AuthHeading title="Vítej v týmu">Nastav si jméno a heslo pro účet {email}. Pak tě pustíme rovnou do plánu.</AuthHeading>
      <div className="mt-8 flex flex-col gap-5 xl:mt-[42px]">
        <Field label="Jméno a příjmení" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        <PasswordField label="Heslo" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      {error && (
        <Notice tone="error" className="mt-6">
          {error}
        </Notice>
      )}
      <SubmitButton pending={pending} pendingLabel="Ukládám…" className="mt-8 xl:mt-[42px]">
        Přijmout pozvánku
      </SubmitButton>
    </form>
  );
}
