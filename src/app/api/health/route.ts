import { connection } from "next/server";
import pkg from "../../../../package.json";

/** Availability check for the admin's monitoring (admin/docs/instance-contract.md, section 4). */
export async function GET() {
  await connection();
  return Response.json(
    { status: "ok", version: process.env.APP_VERSION ?? pkg.version },
    { headers: { "cache-control": "no-store" } },
  );
}
