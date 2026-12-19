import { requireAdmin } from "@/lib/auth";
import { ok, route } from "@/lib/http";

export const GET = route(async (req) => {
  const admin = await requireAdmin(req);
  return ok({ user_id: admin.id, email: admin.email, role: admin.role });
});
