export function GET() {
  return Response.json({ status: "ok", service: "socialbridge-admin" }, { headers: { "Cache-Control": "no-store" } });
}
