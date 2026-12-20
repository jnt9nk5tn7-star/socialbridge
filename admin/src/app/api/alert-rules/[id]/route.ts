import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { updateRule } from "@/lib/control/alert-store";
import { getDb } from "@/lib/db/postgres";
import { body, idParam, notFound, ok, route } from "@/lib/http";

const schema = z
  .object({
    threshold: z.number().finite(),
    comparator: z.enum([">", ">=", "<", "<="]),
    severity: z.enum(["info", "warning", "critical"]),
    enabled: z.boolean(),
    description: z.string().trim().min(1).max(200),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nic ke změně.");

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin(req, "owner");
  const id = await idParam(params);
  const rule = await updateRule(getDb(), admin, id, await body(req, schema));
  if (!rule) throw notFound("Pravidlo");
  return ok({ rule });
});
