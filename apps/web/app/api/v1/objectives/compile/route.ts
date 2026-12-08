import { randomUUID } from "node:crypto";
import { z } from "zod";
import { CompiledObjectiveSchema, createInferenceProvider, resolvePlanningModel } from "@autera/ai-gateway";
import { topologicalSort } from "@autera/core";
import { factoryContentHash } from "@autera/evolution";
import { database } from "@autera/database";
import { readSession } from "@/lib/session";
import { apiError } from "@/lib/http";
import { beginBuilderTurn, finishBuilderTurn } from "@/lib/builder-history";
import { replyToBuilder } from "@/lib/builder-conversation";
import { isGreeting } from "@/lib/builder-greeting";

const RequestSchema = z.object({ organizationId: z.string().uuid(), title: z.string().trim().min(2).max(160), statement: z.string().trim().min(2).max(8000), priority: z.coerce.number().int().min(0).max(100).default(50), chatId: z.string().uuid().optional(), mode: z.enum(["chat", "plan"]).optional() });
const estimateMicros = 250_000n;

export async function POST(request: Request) {
  const session = await readSession(); if (!session) return Response.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  try {
    const idempotencyKey = request.headers.get("idempotency-key");
    if (!idempotencyKey || idempotencyKey.length > 200) return Response.json({ error: { code: "idempotency_required", message: "A valid Idempotency-Key is required" } }, { status: 400 });
    const input = RequestSchema.parse(await request.json());
    const mode = input.chatId && (input.mode !== "plan" || isGreeting(input.statement)) ? "chat" : "plan";
    if (mode === "plan" && (input.statement.length < 20 || isGreeting(input.statement))) {
      return Response.json({ error: { code: "objective_too_short", message: "Describe an engineering goal in at least 20 characters to plan a workflow." } }, { status: 400 });
    }
    if (!input.chatId) return compileObjective(input, session.userId, idempotencyKey);

    const saved = await beginBuilderTurn(session.userId, input.chatId, input.organizationId, idempotencyKey, input.statement, mode);
    if (!saved) return Response.json({ error: { code: "chat_not_found", message: "Chat not found or you do not have access to this workspace" } }, { status: 404 });
    if (saved.replay) {
      const { status, reply } = saved.turn;
      const history = { chatId: input.chatId, reply, status };
      return Response.json({ history: { ...history, mode: saved.turn.mode } }, { status: status === "pending" ? 202 : 200 });
    }

    const response = mode === "chat"
      ? await replyToBuilder(session.userId, input.organizationId, input.chatId, saved.turn.id, input.statement).catch(apiError)
      : await compileObjective(input, session.userId, `builder:${input.chatId}:${idempotencyKey}`);
    const result = await response.json() as { reply?: string; objective?: { summary?: string }; tasks?: unknown[]; error?: { message?: string } };
    const status = response.ok ? "success" : "error";
    const message = response.ok
      ? result.reply ?? `${result.objective?.summary ?? "Objective compiled"} · Tasks proposed: ${result.tasks?.length ?? 0}.`
      : result.error?.message ?? "Objective compilation failed";
    try {
      const reply = await finishBuilderTurn(input.chatId, saved.turn.id, status, message);
      return Response.json({ ...result, history: { chatId: input.chatId, reply, status, mode } }, { status: response.status });
    } catch (error) {
      console.error("Builder reply could not be saved", { name: error instanceof Error ? error.name : "Unknown error" });
      return Response.json({ ...result, history: { chatId: input.chatId, reply: null, status: "pending", mode } }, { status: response.status });
    }
  } catch (error) { return apiError(error); }
}

async function compileObjective(input: z.infer<typeof RequestSchema>, userId: string, idempotencyKey: string) {
  let reservation: { objectiveId: string; factoryVersionId: string; traceId: string } | undefined;
  let existingObjectiveId: string | undefined;
  try {
    const provider = createInferenceProvider();
    const planningModel = resolvePlanningModel();
    if (!provider.isConfigured() || !planningModel) return Response.json({ error: { code: "ai_unconfigured", message: "Configure an AI provider and planning model before objectives can be compiled" } }, { status: 503 });
    const sql = database();
    await sql.begin(async (transaction) => {
      const [membership] = await transaction<Array<{ role: string }>>`SELECT role FROM organization_memberships WHERE organization_id=${input.organizationId} AND user_id=${userId} FOR SHARE`;
      if (!membership || !["owner", "administrator", "developer"].includes(membership.role)) throw new Error("You do not have permission to create tasks in this organization");
      const [factory] = await transaction<Array<{ id: string }>>`SELECT id FROM factory_versions WHERE organization_id=${input.organizationId} AND status='active'`;
      if (!factory) throw new Error("Organization has no active factory version");
      const [existing] = await transaction<Array<{ objective_id: string | null; trace_id: string }>>`SELECT target_id::uuid objective_id, trace_id FROM audit_events WHERE organization_id=${input.organizationId} AND action='objective.compile.request' AND payload->>'idempotencyKey'=${idempotencyKey} LIMIT 1`;
      if (existing?.objective_id) { existingObjectiveId = existing.objective_id; return; }
      await transaction`INSERT INTO budget_accounts (organization_id, period_start, period_type, limit_micros)
        SELECT id, CURRENT_DATE, 'daily', daily_budget_micros FROM organizations WHERE id=${input.organizationId} ON CONFLICT DO NOTHING`;
      const [account] = await transaction<Array<{ limit_micros: string; consumed_micros: string; reserved_micros: string }>>`SELECT limit_micros::text, consumed_micros::text, reserved_micros::text FROM budget_accounts WHERE organization_id=${input.organizationId} AND period_type='daily' AND period_start=CURRENT_DATE FOR UPDATE`;
      if (!account) throw new Error("Daily budget account is missing");
      if (BigInt(account.limit_micros) - BigInt(account.consumed_micros) - BigInt(account.reserved_micros) < estimateMicros) throw new Error("Daily budget does not have enough available capacity for objective compilation");
      const [objective] = await transaction<Array<{ id: string }>>`INSERT INTO objectives (organization_id, title, statement, created_by) VALUES (${input.organizationId}, ${input.title}, ${input.statement}, ${userId}) RETURNING id`;
      if (!objective) throw new Error("Objective insert failed");
      const traceId = randomUUID();
      await transaction`UPDATE budget_accounts SET reserved_micros=reserved_micros+${estimateMicros.toString()}, version=version+1 WHERE organization_id=${input.organizationId} AND period_type='daily' AND period_start=CURRENT_DATE`;
      await transaction`INSERT INTO budget_ledger (organization_id, kind, amount_micros, provider_reported, idempotency_key) VALUES (${input.organizationId}, 'reservation', ${estimateMicros.toString()}, false, ${`objective:${objective.id}:reserve`})`;
      await transaction`INSERT INTO audit_events (organization_id, actor_type, actor_id, action, target_type, target_id, decision, payload, trace_id) VALUES (${input.organizationId}, 'user', ${userId}, 'objective.compile.request', 'objective', ${objective.id}, 'allowed', ${transaction.json({ idempotencyKey, estimatedReservationMicros: estimateMicros.toString() })}, ${traceId})`;
      reservation = { objectiveId: objective.id, factoryVersionId: factory.id, traceId };
    });
    if (existingObjectiveId) {
      const [objective] = await sql<Array<{ id: string; status: string }>>`SELECT id,status FROM objectives WHERE id=${existingObjectiveId} AND organization_id=${input.organizationId}`;
      const tasks = await sql<Array<{ id: string; title: string; status: string }>>`SELECT id,title,status FROM tasks WHERE objective_id=${existingObjectiveId} AND organization_id=${input.organizationId} ORDER BY created_at`;
      return Response.json({ objective, tasks, idempotentReplay: true });
    }
    if (!reservation) throw new Error("Objective reservation did not complete");
    const reserved = reservation;
    const result = await provider.generateStructured({
      model: planningModel,
      schema: CompiledObjectiveSchema,
      system: "You are Autera's bounded objective compiler. Return only valid JSON. Decompose the objective into the smallest useful acyclic engineering task DAG. Every task needs deterministic verification. Do not grant permissions or invent repository facts.",
      prompt: `Compile this authorized objective. Title: ${input.title}\nObjective: ${input.statement}\nUse stable local task IDs and reference only those IDs in dependencies.`
    });
    const sorted = topologicalSort(result.value.tasks.map((task) => ({ id: task.id, dependencies: task.dependencies })));
    const taskIdMap = new Map(sorted.map((task) => [task.id, randomUUID()]));
    const snapshot = { schemaVersion: 1, factoryVersionId: reserved.factoryVersionId, codeRevision: process.env.COMMIT_REF ?? null, model: result.model, plan: result.value };
    await sql.begin(async (transaction) => {
      for (const task of result.value.tasks) {
        const id = taskIdMap.get(task.id); if (!id) throw new Error(`Missing generated task ID for ${task.id}`);
        await transaction`INSERT INTO tasks (id, organization_id, objective_id, factory_version_id, title, description, acceptance_criteria, required_capabilities, verification_requirements, status, priority, estimated_cost_micros, maximum_cost_micros) VALUES (${id}, ${input.organizationId}, ${reserved.objectiveId}, ${reserved.factoryVersionId}, ${task.title}, ${task.description}, ${transaction.json(result.value.requirements.flatMap((requirement) => requirement.acceptanceCriteria))}, ${transaction.json(task.requiredCapabilities)}, ${transaction.json(task.verification)}, 'proposed', ${input.priority}, 0, 0)`;
      }
      for (const task of result.value.tasks) for (const dependency of task.dependencies) {
        const taskId = taskIdMap.get(task.id); const dependencyId = taskIdMap.get(dependency); if (!taskId || !dependencyId) throw new Error(`Unknown generated dependency ${dependency}`);
        await transaction`INSERT INTO task_dependencies (organization_id, task_id, depends_on_task_id) VALUES (${input.organizationId}, ${taskId}, ${dependencyId})`;
      }
      await transaction`UPDATE objectives SET acceptance_criteria=${transaction.json(result.value.requirements.flatMap((requirement) => requirement.acceptanceCriteria))}, status='compiled' WHERE id=${reserved.objectiveId}`;
      await transaction`INSERT INTO workflow_revisions (objective_id, organization_id, factory_version_id, content_hash, snapshot)
        VALUES (${reserved.objectiveId}, ${input.organizationId}, ${reserved.factoryVersionId}, ${factoryContentHash(snapshot)}, ${transaction.json(snapshot)})`;
      await transaction`UPDATE budget_accounts SET reserved_micros=reserved_micros-${estimateMicros.toString()}, consumed_micros=consumed_micros+${estimateMicros.toString()}, version=version+1 WHERE organization_id=${input.organizationId} AND period_type='daily' AND period_start=CURRENT_DATE`;
      await transaction`INSERT INTO budget_ledger (organization_id, kind, amount_micros, token_usage, provider_reported, idempotency_key) VALUES (${input.organizationId}, 'consumption', ${estimateMicros.toString()}, ${transaction.json({ ...result.usage })}, false, ${`objective:${reserved.objectiveId}:consume`})`;
      await transaction`INSERT INTO execution_events (organization_id, trace_id, factory_version_id, event_type, payload) VALUES (${input.organizationId}, ${reserved.traceId}, ${reserved.factoryVersionId}, 'objective.compiled', ${transaction.json({ objectiveId: reserved.objectiveId, model: result.model, usage: { ...result.usage }, durationMs: result.durationMs, taskCount: result.value.tasks.length, costBasis: "configured estimate" })})`;
      await transaction`INSERT INTO outbox_events (organization_id, topic, aggregate_type, aggregate_id, payload, idempotency_key) VALUES (${input.organizationId}, 'objective.compiled', 'objective', ${reserved.objectiveId}, ${transaction.json({ objectiveId: reserved.objectiveId })}, ${`objective:${reserved.objectiveId}:compiled`})`;
    });
    return Response.json({ objective: { id: reserved.objectiveId, summary: result.value.summary }, tasks: sorted.map((task) => ({ id: taskIdMap.get(task.id), localId: task.id })) }, { status: 201 });
  } catch (error) {
    if (reservation) {
      const recover = reservation;
      try { const sql = database(); await sql.begin(async (transaction) => { await transaction`UPDATE budget_accounts SET reserved_micros=GREATEST(0,reserved_micros-${estimateMicros.toString()}), version=version+1 WHERE organization_id=(SELECT organization_id FROM objectives WHERE id=${recover.objectiveId}) AND period_type='daily' AND period_start=CURRENT_DATE`; await transaction`INSERT INTO budget_ledger (organization_id,kind,amount_micros,provider_reported,idempotency_key) SELECT organization_id,'release',${estimateMicros.toString()},false,${`objective:${recover.objectiveId}:release`} FROM objectives WHERE id=${recover.objectiveId} ON CONFLICT DO NOTHING`; await transaction`INSERT INTO execution_events (organization_id, trace_id, factory_version_id, event_type, payload) SELECT organization_id, ${recover.traceId}, ${recover.factoryVersionId}, 'objective.compile_failed', ${transaction.json({ error: error instanceof Error ? error.message : "Unknown compilation error" })} FROM objectives WHERE id=${recover.objectiveId}`; }); } catch (recoveryError) { console.error("Objective reservation recovery failed", recoveryError); }
    }
    return apiError(error);
  }
}
