import { after } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { controlDeps } from "@/lib/control/deps";
import { createInstance, listInstances } from "@/lib/control/instances";
import { healthColor } from "@/lib/control/alerts";
import { runDueJobs } from "@/lib/control/jobs/runner";
import { DEPLOYMENT_MODES, INSTANCE_STATUSES, type AlertSeverity } from "@/lib/control/types";
import { getDb } from "@/lib/db/postgres";
import { body, HttpError, ok, query, route } from "@/lib/http";

const listQuery = z.object({
  status: z.enum(INSTANCE_STATUSES).optional(),
  mode: z.enum(DEPLOYMENT_MODES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export const GET = route(async (req) => {
  await requireAdmin(req, "viewer");
  const rows = await listInstances(getDb(), query(req, listQuery));
  return ok({
    instances: rows.map((r) => ({
      ...r,
      health: r.status === "active"
        ? healthColor(r.worst_severity ? [{ severity: r.worst_severity as AlertSeverity }] : [], r.has_data)
        : "unknown",
    })),
  });
});

const REGIONS = [
  "eu-central-1",
  "eu-central-2",
  "eu-west-1",
  "eu-west-2",
  "eu-west-3",
  "eu-north-1",
  "us-east-1",
  "us-east-2",
  "us-west-1",
  "us-west-2",
  "ca-central-1",
  "sa-east-1",
  "ap-south-1",
  "ap-southeast-1",
  "ap-southeast-2",
  "ap-northeast-1",
  "ap-northeast-2",
  "ap-east-1",
] as const;

const createSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    slug: z.string().regex(/^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/, "malá písmena, číslice a pomlčky, max 40 znaků"),
    deployment_mode: z.enum(DEPLOYMENT_MODES).default("shared"),
    plan: z.string().trim().min(1).max(50),
    limits: z.record(z.string(), z.number().int().nonnegative()).default({}),
    feature_flags: z.record(z.string(), z.boolean()).default({}),
    owner_email: z.email(),
    locale: z.string().min(2).max(10).default("cs"),
    time_zone: z.string().min(1).max(64).default("Europe/Prague"),
    country_code: z.string().length(2).toUpperCase().default("CZ"),
    region: z.enum(REGIONS).optional(),
  })
  .refine((v) => v.deployment_mode === "shared" || v.region, {
    message: "Dedikovaná instance potřebuje region.",
    path: ["region"],
  });

export const POST = route(async (req) => {
  const admin = await requireAdmin(req, "owner");
  const input = await body(req, createSchema);
  if (!Intl.supportedValuesOf("timeZone").includes(input.time_zone) && input.time_zone !== "UTC") {
    throw new HttpError(422, "invalid_input", `Neznámé časové pásmo ${input.time_zone}.`);
  }
  const { instance, job } = await createInstance(getDb(), admin, {
    slug: input.slug,
    name: input.name,
    deploymentMode: input.deployment_mode,
    plan: input.plan,
    limits: input.limits,
    featureFlags: input.feature_flags,
    ownerEmail: input.owner_email,
    locale: input.locale,
    timeZone: input.time_zone,
    countryCode: input.country_code,
    region: input.region,
  });
  // start right away instead of waiting for the next cron run
  after(() => runDueJobs(controlDeps(), { limit: 3, budgetMs: 25_000 }).then(() => undefined));
  return ok({ instance, job }, 201);
});
