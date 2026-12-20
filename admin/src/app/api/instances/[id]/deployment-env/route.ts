import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/control/audit";
import { controlDeps } from "@/lib/control/deps";
import { getDeployment } from "@/lib/control/instances";
import { secretPrefix } from "@/lib/control/jobs/steps";
import { getDb } from "@/lib/db/postgres";
import { HttpError, idParam, notFound, ok, route } from "@/lib/http";

/**
 * Environment variables for deploying a dedicated instance by hand. Contains
 * secrets: owner only, and every read is written to the audit log.
 */
export const GET = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "owner");
  const id = await idParam(params);
  const db = getDb();
  const deployment = await getDeployment(db, id);
  if (!deployment) throw notFound("Dedikované nasazení");
  if (!deployment.supabase_url) throw new HttpError(409, "conflict", "Supabase projekt ještě není založený.");
  const { secrets } = controlDeps();
  const prefix = secretPrefix(id);
  const [anon, serviceRole, intake] = await Promise.all([
    secrets.get(`${prefix}anon_key`),
    secrets.get(`${prefix}service_role_key`),
    secrets.get(`${prefix}intake_token`),
  ]);
  await audit(db, admin, { action: "deployment.env_read", targetType: "instance", targetId: id });
  return ok({
    env: {
      NEXT_PUBLIC_SUPABASE_URL: deployment.supabase_url,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: anon,
      SUPABASE_SERVICE_ROLE_KEY: serviceRole,
      CONTROL_URL: new URL(req.url).origin,
      CONTROL_INSTANCE_ID: id,
      CONTROL_INTAKE_TOKEN: intake,
    },
  });
});
