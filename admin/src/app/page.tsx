import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { healthColor } from "@/lib/control/alerts";
import { listInstances, listUnmanagedWorkspaces } from "@/lib/control/instances";
import type { AlertSeverity } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { env } from "@/lib/env";
import { adopt, signOut } from "./actions";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  provisioning: "Zakládá se",
  active: "Aktivní",
  suspended: "Pozastavená",
  archived: "Archivovaná",
  failed: "Chyba",
};
const HEALTH: Record<string, string> = { green: "V pořádku", orange: "Varování", red: "Kritické", unknown: "Bez dat" };
const MODE: Record<string, string> = { shared: "Sdílená", dedicated: "Dedikovaná" };

const date = (v: string | Date) =>
  new Intl.DateTimeFormat("cs-CZ", { dateStyle: "medium", timeZone: "Europe/Prague" }).format(new Date(v));

export default async function Home() {
  const session = await currentAdmin();
  if (session.state !== "ok") redirect("/prihlaseni");
  const { admin } = session;
  const db = getDb();
  const [instances, unmanaged] = await Promise.all([listInstances(db, {}), listUnmanagedWorkspaces(db)]);
  const e = env();
  const missing = [
    !e.CRON_SECRET && "CRON_SECRET (plánované úlohy a monitoring)",
    !e.CONTROL_SHARED_APP_TOKEN && "CONTROL_SHARED_APP_TOKEN (tickety z aplikace)",
  ].filter(Boolean) as string[];

  const rows = instances.map((r) => ({
    ...r,
    health:
      r.status === "active"
        ? healthColor(r.worst_severity ? [{ severity: r.worst_severity as AlertSeverity }] : [], r.has_data)
        : "unknown",
  }));
  const openAlerts = rows.reduce((n, r) => n + r.open_alerts, 0);
  const openTickets = rows.reduce((n, r) => n + r.open_tickets, 0);

  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Social Bridge Admin</h1>
          <span className="muted">
            {admin.email} · role {admin.role}
          </span>
        </div>
        <form action={signOut}>
          <button className="ghost" type="submit">Odhlásit</button>
        </form>
      </header>

      <section className="stats">
        <div className="stat"><b>{rows.filter((r) => r.status === "active").length}</b><span className="muted">aktivních instancí</span></div>
        <div className="stat"><b>{rows.length}</b><span className="muted">instancí celkem</span></div>
        <div className="stat"><b>{openAlerts}</b><span className="muted">otevřených upozornění</span></div>
        <div className="stat"><b>{openTickets}</b><span className="muted">otevřených ticketů</span></div>
      </section>

      {missing.length > 0 && (
        <div className="card">
          <h2>Chybí nastavení</h2>
          <p className="muted">Admin běží, ale tyto proměnné ve Vercelu zatím nejsou vyplněné:</p>
          <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}

      <div className="card">
        <h2>Instance</h2>
        {rows.length === 0 ? (
          <p className="empty">Zatím žádná instance. Pracovní prostory z aplikace můžeš převzít níže.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Název</th>
                <th>Stav</th>
                <th>Zdraví</th>
                <th className="hide-sm">Režim</th>
                <th className="hide-sm">Tarif</th>
                <th className="hide-sm">Vlastník</th>
                <th>Upozornění</th>
                <th>Tickety</th>
                <th className="hide-sm">Založeno</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.name}</b>
                    <div className="muted">{r.slug}</div>
                  </td>
                  <td><span className="tag">{STATUS[r.status] ?? r.status}</span></td>
                  <td><span className={`dot ${r.health}`} />{HEALTH[r.health]}</td>
                  <td className="hide-sm">{MODE[r.deployment_mode]}</td>
                  <td className="hide-sm">{r.plan}</td>
                  <td className="hide-sm">{r.owner_email || "—"}</td>
                  <td>{r.open_alerts}</td>
                  <td>{r.open_tickets}</td>
                  <td className="hide-sm">{date(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Pracovní prostory mimo admin</h2>
        <p className="muted">
          Prostory, které si uživatelé založili sami v aplikaci. Převzetím z nich admin udělá sdílenou instanci
          (bez zásahu do dat prostoru).
        </p>
        {unmanaged.length === 0 ? (
          <p className="empty">Všechny prostory už admin spravuje.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Prostor</th>
                <th className="hide-sm">Vlastník</th>
                <th>Členů</th>
                <th className="hide-sm">Založeno</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {unmanaged.map((w) => (
                <tr key={w.id}>
                  <td>
                    <b>{w.name}</b>
                    <div className="muted">{w.slug}</div>
                  </td>
                  <td className="hide-sm">{w.owner_email ?? "—"}</td>
                  <td>{w.members}</td>
                  <td className="hide-sm">{date(w.created_at)}</td>
                  <td style={{ textAlign: "right" }}>
                    {admin.role === "owner" && (
                      <form action={adopt}>
                        <input type="hidden" name="workspace_id" value={w.id} />
                        <button type="submit">Převzít</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
