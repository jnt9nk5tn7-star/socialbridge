import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/control/audit";
import { getDeployment, updateDeployment } from "@/lib/control/instances";
import { getDb } from "@/lib/db/postgres";
import { body, idParam, notFound, ok, route } from "@/lib/http";

const schema = z
  .object({
    hosting_project_id: z.string().trim().min(1).max(200).nullable(),
    domain: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/, "doména bez https://")
      .nullable(),
    health_url: z.url().nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nic ke změně.");

/** Manual hosting details of a dedicated instance (until hosting is automated). */
export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "owner");
  const id = await idParam(params);
  const patch = await body(req, schema);
  const deployment = await getDb().transaction(async (tx) => {
    if (!(await getDeployment(tx, id))) throw notFound("Dedikované nasazení");
    await updateDeployment(tx, id, patch);
    await audit(tx, admin, { action: "deployment.update", targetType: "instance", targetId: id, diff: patch });
    return getDeployment(tx, id);
  });
  return ok({ deployment });
});
