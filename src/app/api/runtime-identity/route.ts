import { serverEnv } from "@/config/env/server";
import { buildRuntimeIdentity } from "@/lib/runtime-identity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  if (serverEnv.environment === "production") {
    return new Response(null, { status: 404 });
  }

  return Response.json(
    buildRuntimeIdentity({
      url: request.url,
      environment: serverEnv.environment,
      configuredPort: serverEnv.baseUrl.port
        ? Number(serverEnv.baseUrl.port)
        : serverEnv.baseUrl.protocol === "https:"
          ? 443
          : 80,
      runtimeId: serverEnv.runtimeId,
    }),
    { headers: { "Cache-Control": "no-store" } },
  );
}
