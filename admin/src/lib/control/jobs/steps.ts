import type { Db } from "@/lib/db/types";
import { getDeployment, setInstanceStatus, setWorkspaceId, updateDeployment } from "../instances";
import {
  PermanentError,
  type HealthProbe,
  type MigrationSource,
  type Notifier,
  type SecretStore,
  type SupabaseManagement,
  type TenantTarget,
} from "../ports";
import {
  deleteWorkspace,
  ensureWorkspace,
  findUserIdByEmail,
  isOwner,
  setWorkspaceSuspended,
  updateWorkspaceSettings,
} from "../tenant";
import type { Deployment, Instance, Job } from "../types";
import { done, wait, type Step, type StepContext } from "./engine";

export interface JobDeps {
  db: Db;
  management: SupabaseManagement | null;
  secrets: SecretStore;
  migrations: MigrationSource;
  notifier: Notifier;
  health: HealthProbe;
  /** The shared Social Bridge project. */
  sharedTarget: TenantTarget;
  /** A dedicated project, built from its deployment record and secrets. */
  dedicatedTarget(deployment: Deployment): Promise<TenantTarget>;
  randomSecret(): string;
  hash(value: string): string;
}

export const secretPrefix = (instanceId: string) => `socialbridge/instance/${instanceId}/`;
export const dedicatedProjectName = (slug: string) => `socialbridge-${slug}`;
/** Migrations of the control plane itself never go to dedicated projects. */
export const isControlMigration = (name: string) => name.includes("_control_");

function requireManagement(deps: JobDeps): SupabaseManagement {
  if (!deps.management) {
    throw new PermanentError(
      "Chybí SUPABASE_MANAGEMENT_TOKEN nebo SUPABASE_ORG_SLUG, dedikovanou instanci nejde založit.",
    );
  }
  return deps.management;
}

function requireDeployment(ctx: StepContext): Deployment {
  if (!ctx.deployment) throw new PermanentError("Dedikovaná instance nemá záznam v control.deployments.");
  return ctx.deployment;
}

async function targetFor(deps: JobDeps, ctx: StepContext): Promise<TenantTarget> {
  if (ctx.instance.deployment_mode === "shared") return deps.sharedTarget;
  return deps.dedicatedTarget(requireDeployment(ctx));
}

function requireWorkspace(instance: Instance): string {
  if (!instance.workspace_id) throw new PermanentError("Instance nemá propojený pracovní prostor v aplikaci.");
  return instance.workspace_id;
}

// --- steps shared by both modes --------------------------------------------

const inviteOwner = (deps: JobDeps): Step => ({
  name: "invite_owner",
  async run(ctx) {
    const target = await targetFor(deps, ctx);
    const existing = await findUserIdByEmail(target.sql, ctx.instance.owner_email);
    const ownerId = existing ?? (await target.auth.inviteUser(ctx.instance.owner_email, target.appUrl));
    return done({ owner_id: ownerId, invited: !existing });
  },
});

const createWorkspace = (deps: JobDeps): Step => ({
  name: "create_workspace",
  async run(ctx) {
    const ownerId = String(ctx.outputs.invite_owner?.owner_id ?? "");
    if (!ownerId) throw new Error("Chybí id vlastníka z kroku invite_owner.");
    const target = await targetFor(deps, ctx);
    const workspaceId = await ensureWorkspace(target.sql, {
      slug: ctx.instance.slug,
      name: ctx.instance.name,
      timeZone: ctx.instance.time_zone,
      countryCode: ctx.instance.country_code,
      ownerId,
    });
    await setWorkspaceId(deps.db, ctx.instance.id, workspaceId);
    return done({ workspace_id: workspaceId });
  },
});

const verifyOwner = (deps: JobDeps): Step => ({
  name: "verify",
  async run(ctx) {
    const target = await targetFor(deps, ctx);
    const workspaceId = String(ctx.outputs.create_workspace?.workspace_id ?? "");
    const ownerId = String(ctx.outputs.invite_owner?.owner_id ?? "");
    if (!(await isOwner(target.sql, workspaceId, ownerId))) {
      throw new Error("Vlastník není členem pracovního prostoru s rolí owner (trigger on_workspace_created?).");
    }
    return done();
  },
});

const setStatus = (deps: JobDeps, name: string, status: Instance["status"]): Step => ({
  name,
  async run(ctx) {
    await setInstanceStatus(deps.db, ctx.instance.id, status);
    return done({ status });
  },
});

const notify = (deps: JobDeps, text: (ctx: StepContext) => string): Step => ({
  name: "notify",
  async run(ctx) {
    try {
      await deps.notifier.notify(text(ctx));
      return done({ sent: true });
    } catch (error) {
      // a notification is never worth failing the job for
      return done({ sent: false, error: error instanceof Error ? error.message : String(error) });
    }
  },
});

const suspendWorkspace = (deps: JobDeps, suspended: boolean): Step => ({
  name: suspended ? "suspend_workspace" : "resume_workspace",
  async run(ctx) {
    const target = await targetFor(deps, ctx);
    await setWorkspaceSuspended(target.sql, requireWorkspace(ctx.instance), suspended);
    return done();
  },
});

// --- dedicated deployments ---------------------------------------------------

const prepareSecrets = (deps: JobDeps): Step => ({
  name: "prepare_secrets",
  async run(ctx) {
    const prefix = secretPrefix(ctx.instance.id);
    if (!(await deps.secrets.get(`${prefix}db_pass`))) {
      await deps.secrets.put(`${prefix}db_pass`, deps.randomSecret(), `DB heslo ${ctx.instance.slug}`);
    }
    let intake = await deps.secrets.get(`${prefix}intake_token`);
    if (!intake) {
      intake = deps.randomSecret();
      await deps.secrets.put(`${prefix}intake_token`, intake, `Intake token ${ctx.instance.slug}`);
    }
    await deps.db.query("update control.instances set intake_token_hash = $2 where id = $1::uuid", [
      ctx.instance.id,
      deps.hash(intake),
    ]);
    await updateDeployment(deps.db, ctx.instance.id, { secrets_ref: prefix });
    return done({ secrets_ref: prefix });
  },
});

const createSupabaseProject = (deps: JobDeps): Step => ({
  name: "create_supabase_project",
  async run(ctx) {
    const management = requireManagement(deps);
    const deployment = requireDeployment(ctx);
    if (deployment.supabase_project_ref) return done({ ref: deployment.supabase_project_ref, reused: true });
    const name = dedicatedProjectName(ctx.instance.slug);
    // a crash between creating the project and saving its ref must not create a second one
    const found = await management.findProjectByName(name);
    const ref =
      found?.ref ??
      (
        await management.createProject({
          name,
          region: deployment.region,
          dbPass: (await deps.secrets.get(`${secretPrefix(ctx.instance.id)}db_pass`)) ?? "",
        })
      ).ref;
    await updateDeployment(deps.db, ctx.instance.id, {
      supabase_project_ref: ref,
      supabase_url: `https://${ref}.supabase.co`,
    });
    return done({ ref, reused: Boolean(found) });
  },
});

const waitSupabaseReady = (deps: JobDeps): Step => ({
  name: "wait_supabase_ready",
  async run(ctx) {
    const management = requireManagement(deps);
    const ref = requireDeployment(ctx).supabase_project_ref!;
    const status = await management.getProjectStatus(ref);
    if (status === "ACTIVE_HEALTHY") return done({ status });
    if (status === "INIT_FAILED") throw new PermanentError(`Supabase projekt ${ref} se nepodařilo spustit.`);
    return wait(`Supabase projekt ${ref} startuje (${status}).`, 30);
  },
});

const applyMigrations = (deps: JobDeps, name = "apply_migrations"): Step => ({
  name,
  async run(ctx) {
    const management = requireManagement(deps);
    const ref = requireDeployment(ctx).supabase_project_ref;
    if (!ref) throw new PermanentError("Instance nemá Supabase projekt.");
    const applied = new Set(await management.listAppliedMigrations(ref));
    const all = (await deps.migrations.list()).filter((m) => !isControlMigration(m.name));
    const pending = all.filter((m) => !applied.has(m.name) && !applied.has(m.name.split("_")[0]));
    for (const m of pending) {
      await management.applyMigration(ref, m.name, m.sql);
    }
    const schemaVersion = all.at(-1)?.name ?? null;
    await updateDeployment(deps.db, ctx.instance.id, { schema_version: schemaVersion });
    return done({ applied: pending.map((m) => m.name), schema_version: schemaVersion });
  },
});

const storeApiKeys = (deps: JobDeps): Step => ({
  name: "store_api_keys",
  async run(ctx) {
    const management = requireManagement(deps);
    const ref = requireDeployment(ctx).supabase_project_ref!;
    const prefix = secretPrefix(ctx.instance.id);
    const keys = await management.getApiKeys(ref);
    await deps.secrets.put(`${prefix}anon_key`, keys.anon, `Anon key ${ctx.instance.slug}`);
    await deps.secrets.put(`${prefix}service_role_key`, keys.serviceRole, `Service role key ${ctx.instance.slug}`);
    return done();
  },
});

/**
 * Hosting is not automated yet: an admin deploys the app, fills in hosting
 * project and domain (PATCH /api/instances/:id/deployment) and the step goes on
 * once the app answers on https://<domain>/api/health.
 */
const deployApp = (deps: JobDeps, name = "deploy_app", targetVersion?: string): Step => ({
  name,
  async run(ctx) {
    const deployment = (await getDeployment(deps.db, ctx.instance.id)) ?? requireDeployment(ctx);
    if (!deployment.hosting_project_id || !deployment.domain) {
      return wait(
        "Čeká na ruční nasazení aplikace: nasaďte ji s proměnnými z GET /api/instances/:id/deployment-env a vyplňte hosting a doménu.",
        300,
      );
    }
    const url = deployment.health_url ?? `https://${deployment.domain}/api/health`;
    const health = await deps.health.check(url);
    if (!health.ok) return wait(`Aplikace na ${url} zatím neodpovídá (${health.error ?? "chyba"}).`, 120);
    if (targetVersion && health.version !== targetVersion) {
      return wait(`Aplikace běží na verzi ${health.version ?? "?"}, čeká se na ${targetVersion}.`, 300);
    }
    await updateDeployment(deps.db, ctx.instance.id, {
      app_version: health.version,
      health_url: url,
      last_deploy_at: new Date().toISOString(),
    });
    return done({ app_version: health.version });
  },
});

const manualConfirmation = (name: string, message: (ctx: StepContext) => string): Step => ({
  name,
  async run(ctx) {
    return ctx.confirmed(name) ? done() : wait(message(ctx), 600);
  },
});

const deleteSupabaseProject = (deps: JobDeps): Step => ({
  name: "delete_supabase_project",
  async run(ctx) {
    const ref = requireDeployment(ctx).supabase_project_ref;
    if (ref) await requireManagement(deps).deleteProject(ref);
    return done({ ref });
  },
});

const purgeSecrets = (deps: JobDeps): Step => ({
  name: "purge_secrets",
  async run(ctx) {
    await deps.secrets.deleteByPrefix(secretPrefix(ctx.instance.id));
    return done();
  },
});

const deleteSharedWorkspace = (deps: JobDeps): Step => ({
  name: "delete_workspace",
  async run(ctx) {
    if (ctx.instance.workspace_id) await deleteWorkspace(deps.sharedTarget.sql, ctx.instance.workspace_id);
    return done();
  },
});

const syncSettings = (deps: JobDeps): Step => ({
  name: "sync_settings",
  async run(ctx) {
    const target = await targetFor(deps, ctx);
    await updateWorkspaceSettings(target.sql, requireWorkspace(ctx.instance), {
      name: ctx.instance.name,
      timeZone: ctx.instance.time_zone,
      countryCode: ctx.instance.country_code,
    });
    return done();
  },
});

// --- plans -------------------------------------------------------------------

/** The ordered steps of a job. */
export function planJob(deps: JobDeps, job: Job, instance: Instance): Step[] {
  const dedicated = instance.deployment_mode === "dedicated";
  const label = `${instance.name} (${instance.slug})`;

  switch (job.type) {
    case "create": {
      const tenantSteps = [inviteOwner(deps), createWorkspace(deps), verifyOwner(deps)];
      const finish = [
        setStatus(deps, "activate", "active"),
        notify(deps, () => `Instance ${label} je založená a vlastník ${instance.owner_email} dostal pozvánku.`),
      ];
      if (!dedicated) return [...tenantSteps, ...finish];
      return [
        prepareSecrets(deps),
        createSupabaseProject(deps),
        waitSupabaseReady(deps),
        applyMigrations(deps),
        storeApiKeys(deps),
        deployApp(deps),
        manualConfirmation(
          "oauth_redirects",
          (ctx) =>
            `Zaregistrujte redirect URI pro https://${ctx.deployment?.domain ?? "<doména>"} u Meta a LinkedIn aplikace a potvrďte krok.`,
        ),
        ...tenantSteps,
        ...finish,
      ];
    }
    case "sync":
      return [syncSettings(deps)];
    case "suspend":
      return [suspendWorkspace(deps, true), setStatus(deps, "mark_suspended", "suspended")];
    case "resume":
      return [suspendWorkspace(deps, false), setStatus(deps, "mark_active", "active")];
    case "archive":
      return [suspendWorkspace(deps, true), setStatus(deps, "mark_archived", "archived")];
    case "delete":
      if (!dedicated) return [deleteSharedWorkspace(deps), setStatus(deps, "mark_deleted", "deleted")];
      return [
        deleteSupabaseProject(deps),
        manualConfirmation("hosting_removed", () => "Odstraňte projekt na hostingu a doménu a potvrďte krok."),
        purgeSecrets(deps),
        setStatus(deps, "mark_deleted", "deleted"),
      ];
    case "upgrade": {
      if (!dedicated) throw new PermanentError("Sdílené instance se aktualizují s hlavní aplikací.");
      const target = typeof job.params.target_version === "string" ? job.params.target_version : undefined;
      return [applyMigrations(deps), deployApp(deps, "deploy_version", target)];
    }
  }
}
