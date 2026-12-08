import { z } from "zod";
import { database } from "@autera/database";
import { resolvePlanningModel } from "@autera/ai-gateway";
import { factoryContentHash } from "@autera/evolution";
import { readSession } from "@/lib/session";
import { apiError, rejectCrossOriginAuth } from "@/lib/http";

const OrganizationSchema = z.object({
  name: z.string().trim().min(2).max(100), slug: z.string().trim().min(2).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(50),
  description: z.string().trim().max(1000).default(""), objective: z.string().trim().min(10).max(4000),
  technologyStack: z.array(z.string().min(1).max(80)).max(30), dailyBudgetUsd: z.number().min(.1).max(10_000), maxConcurrentWorkers: z.number().int().min(1).max(20)
});

export async function GET() {
  try {
    const session = await readSession(); if (!session) return Response.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
    const rows = await database()<Array<{ id: string; slug: string; name: string; role: string; created_at: Date }>>`
      SELECT o.id, o.slug, o.name, m.role, o.created_at FROM organizations o JOIN organization_memberships m ON m.organization_id = o.id WHERE m.user_id = ${session.userId} ORDER BY o.created_at
    `;
    return Response.json({ organizations: rows });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  const forbidden = rejectCrossOriginAuth(request);
  if (forbidden) return forbidden;
  const isForm = request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded");
  const navigate = isForm && !request.headers.get("accept")?.includes("application/json");
  const seeOther = (location: string) => new Response(null, { status: 303, headers: { Location: location } });

  try {
    const session = await readSession();
    if (!session) return navigate ? seeOther("/login") : Response.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });

    const fields = isForm ? Object.fromEntries(await request.formData()) : undefined;
    const idempotencyKey = request.headers.get("idempotency-key") ?? (typeof fields?.requestId === "string" ? fields.requestId : undefined);
    if (!idempotencyKey || idempotencyKey.length > 200) {
      return navigate ? seeOther("/onboarding?error=invalid_request") : Response.json({ error: { code: "idempotency_required", message: "A valid request ID is required" } }, { status: 400 });
    }
    const input = OrganizationSchema.parse(fields ? {
      ...fields,
      technologyStack: (typeof fields.technologyStack === "string" ? fields.technologyStack : "").split(",").map(item => item.trim()).filter(Boolean),
      dailyBudgetUsd: Number(fields.dailyBudgetUsd),
      maxConcurrentWorkers: Number(fields.maxConcurrentWorkers),
    } : await request.json());
    const dailyBudgetMicros = BigInt(Math.round(input.dailyBudgetUsd * 1_000_000));
    const configuration = {
      factory: { version: "1.0.0" }, workforce: { director: "engineering-director-v1", maxConcurrentAgents: input.maxConcurrentWorkers },
      models: { planning: resolvePlanningModel() ?? "unconfigured", coding: "unconfigured", verification: "unconfigured" },
      knowledge: { retrievalStrategy: "hybrid", maxContextTokens: 12000, includeNegativeMemory: true },
      execution: { provider: "github-actions", maxRetries: 2 }, verification: { requireTests: true, requireTypecheck: true, requireReview: true },
      budget: { dailyLimitMicros: dailyBudgetMicros.toString() }
    };
    const contentHash = factoryContentHash(configuration);
    const sql = database();
    let organization: { id: string; slug: string; name: string } | undefined;
    let slugTaken = false;
    await sql.begin(async (transaction) => {
      const existing = await transaction<Array<{ payload: { organizationId?: string } }>>`SELECT payload FROM audit_events WHERE actor_id = ${session.userId} AND action = 'organization.create' AND payload->>'idempotencyKey' = ${idempotencyKey} LIMIT 1`;
      if (existing[0]?.payload.organizationId) {
        const [row] = await transaction<Array<{ id: string; slug: string; name: string }>>`SELECT id, slug, name FROM organizations WHERE id = ${existing[0].payload.organizationId}`;
        if (row) { organization = row; return; }
      }
      const [org] = await transaction<Array<{ id: string; slug: string; name: string }>>`
        INSERT INTO organizations (slug, name, description, objectives, technology_stack, policies, daily_budget_micros, monthly_budget_micros, max_concurrent_workers)
        VALUES (${input.slug}, ${input.name}, ${input.description}, ${transaction.json([input.objective])}, ${transaction.json(input.technologyStack)}, ${transaction.json({ mergeProtectedBranch: "approval_required", deployProduction: "approval_required", modifySecurityPolicy: "denied" })}, ${dailyBudgetMicros.toString()}, ${(dailyBudgetMicros * 30n).toString()}, ${input.maxConcurrentWorkers})
        ON CONFLICT (slug) DO NOTHING RETURNING id, slug, name
      `;
      if (!org) { slugTaken = true; return; }
      await transaction`INSERT INTO organization_memberships (organization_id, user_id, role) VALUES (${org.id}, ${session.userId}, 'owner')`;
      const [factory] = await transaction<Array<{ id: string }>>`
        INSERT INTO factory_versions (organization_id, semantic_version, configuration, content_hash, author_type, author_id, change_description, status)
        VALUES (${org.id}, '1.0.0', ${transaction.json(configuration)}, ${contentHash}, 'user', ${session.userId}, 'Initial factory configuration', 'active') RETURNING id
      `;
      if (!factory) throw new Error("Factory version insert did not return a record");
      await transaction`INSERT INTO employees (organization_id, name, role, department, description, model_assignment, instructions, capabilities, permissions, status) VALUES (${org.id}, 'Engineering Director', 'Engineering Director', 'Engineering', 'Coordinates bounded engineering work under organization policy.', ${resolvePlanningModel() ?? "unconfigured"}, 'Compile objectives, assign work, preserve evidence, and request approvals. Never expand permissions.', ${transaction.json({ planning: 4, coordination: 4, policy: 4 })}, ${transaction.json(["read_repository", "read_knowledge", "propose_task", "request_approval"])}, 'active')`;
      await transaction`INSERT INTO budget_accounts (organization_id, period_start, period_type, limit_micros) VALUES (${org.id}, CURRENT_DATE, 'daily', ${dailyBudgetMicros.toString()})`;
      await transaction`INSERT INTO audit_events (organization_id, actor_type, actor_id, action, target_type, target_id, decision, payload, trace_id) VALUES (${org.id}, 'user', ${session.userId}, 'organization.create', 'organization', ${org.id}, 'allowed', ${transaction.json({ idempotencyKey, organizationId: org.id })}, gen_random_uuid())`;
      organization = org;
    });
    if (slugTaken) {
      return navigate ? seeOther("/onboarding?error=slug_exists") : Response.json({ error: { code: "slug_exists", message: "That organization slug is taken. Choose a different one." } }, { status: 409 });
    }
    if (!organization) throw new Error("Organization transaction completed without a record");
    return navigate ? seeOther("/app/builder") : Response.json({ organization }, { status: 201 });
  } catch (error) {
    const failure = apiError(error);
    if (navigate) return seeOther(failure.status === 400 ? "/onboarding?error=invalid_request" : "/onboarding?error=unavailable");
    return failure;
  }
}
