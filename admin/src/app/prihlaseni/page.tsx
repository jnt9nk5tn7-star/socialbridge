import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { signOut } from "../actions";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await currentAdmin();
  if (session.state === "ok") redirect("/");
  return (
    <main className="auth">
      <h1 style={{ fontSize: 20 }}>Social Bridge Admin</h1>
      {session.state === "forbidden" ? (
        <div className="card">
          <h2>Účet nemá přístup</h2>
          <p>
            Účet <b>{session.email}</b> není mezi administrátory. Přístup přidá vlastník adminu, nebo v SQL:
          </p>
          <p>
            <code>insert into control.admin_users (user_id, role) values (&apos;{session.userId}&apos;, &apos;owner&apos;);</code>
          </p>
          <form action={signOut}>
            <button className="ghost" type="submit">Odhlásit</button>
          </form>
        </div>
      ) : (
        <LoginForm initialStep={session.state === "mfa_required" ? "mfa" : "credentials"} requireMfa={env().ADMIN_REQUIRE_MFA} />
      )}
    </main>
  );
}
