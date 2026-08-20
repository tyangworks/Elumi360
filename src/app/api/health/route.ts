export function GET() {
  return Response.json(
    { status: "ok", service: "elumi360-web" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
