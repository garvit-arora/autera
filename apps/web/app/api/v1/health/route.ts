import { createInferenceProvider, resolvePlanningModel } from "@autera/ai-gateway";
export const dynamic = "force-dynamic";
export function GET() {
  const databaseConfigured = Boolean(process.env.DATABASE_URL || process.env.NETLIFY_DB_URL || process.env.NETLIFY);
  const gateway = createInferenceProvider();
  return Response.json({
    status: databaseConfigured ? "operational" : "degraded",
    version: process.env.COMMIT_REF ?? "local",
    services: {
      database: databaseConfigured ? "configured" : "unconfigured",
      aiGateway: gateway.isConfigured() && resolvePlanningModel() ? "configured" : "unconfigured",
      aiProvider: gateway.kind,
      github: process.env.GITHUB_APP_ID && process.env.GITHUB_APP_PRIVATE_KEY ? "configured" : "unconfigured",
      blobs: process.env.NETLIFY_SITE_ID || process.env.NETLIFY ? "configured" : "unconfigured"
    }
  }, { headers: { "cache-control": "no-store" } });
}
