import { z } from "zod";
import { ConflictError } from "@/lib/control/instances";
import { InvalidTransitionError } from "@/lib/control/ticket-store";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = "Záznam") => new HttpError(404, "not_found", `${what} neexistuje.`);

export function ok(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

type Handler<P> = (req: Request, ctx: { params: Promise<P> }) => Promise<Response>;

/** Wraps a route handler: maps known errors to JSON responses. */
export function route<P = Record<string, never>>(fn: Handler<P>): Handler<P> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json(
          { error: { code: error.code, message: error.message, details: error.details } },
          { status: error.status },
        );
      }
      if (error instanceof ConflictError || error instanceof InvalidTransitionError) {
        return Response.json({ error: { code: "conflict", message: error.message } }, { status: 409 });
      }
      console.error("[admin] unhandled error", error);
      return Response.json({ error: { code: "internal", message: "Interní chyba serveru." } }, { status: 500 });
    }
  };
}

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Tělo požadavku není platný JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(422, "invalid_input", "Neplatná data.", z.treeifyError(parsed.error));
  return parsed.data;
}

export function query<T extends z.ZodType>(req: Request, schema: T): z.infer<T> {
  const url = new URL(req.url);
  const raw: Record<string, string | string[]> = {};
  for (const key of new Set(url.searchParams.keys())) {
    const all = url.searchParams.getAll(key);
    raw[key] = all.length > 1 ? all : all[0];
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(422, "invalid_query", "Neplatné parametry.", z.treeifyError(parsed.error));
  return parsed.data;
}

export const uuid = z.uuid();

export async function idParam(params: Promise<{ id: string }>): Promise<string> {
  const { id } = await params;
  if (!uuid.safeParse(id).success) throw notFound();
  return id;
}

/** Accepts ?status=a&status=b and ?status=a,b */
export const listParam = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? undefined : (Array.isArray(v) ? v : v.split(",")).filter(Boolean)))
    .pipe(z.array(z.enum(values)).optional());
