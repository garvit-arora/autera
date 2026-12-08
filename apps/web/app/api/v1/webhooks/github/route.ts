import { createHash, randomUUID } from "node:crypto";
import { database } from "@autera/database";
import { verifyHmacSha256 } from "@autera/security";
import { apiError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const secret = process.env.GITHUB_WEBHOOK_SECRET; if (!secret) return Response.json({ error: { code: "github_unconfigured", message: "GitHub webhook secret is not configured" } }, { status: 503 });
    const payload = await request.text();
    if (!verifyHmacSha256(payload, request.headers.get("x-hub-signature-256"), secret)) return Response.json({ error: { code: "invalid_signature", message: "Webhook signature is invalid" } }, { status: 401 });
    const deliveryId = request.headers.get("x-github-delivery"); const eventType = request.headers.get("x-github-event");
    if (!deliveryId || !eventType) return Response.json({ error: { code: "invalid_headers", message: "GitHub delivery and event headers are required" } }, { status: 400 });
    const body = JSON.parse(payload) as { installation?: { id?: number }; repository?: { id?: number } };
    const sql = database();
    const [repository] = body.installation?.id ? await sql<Array<{ organization_id: string }>>`SELECT organization_id FROM repositories WHERE installation_id=${body.installation.id} AND (${body.repository?.id ?? null}::bigint IS NULL OR external_id=${body.repository?.id ?? null}) LIMIT 1` : [];
    const inserted = await sql<Array<{ delivery_id: string }>>`INSERT INTO webhook_deliveries (provider, delivery_id, organization_id, event_type, payload_hash, status) VALUES ('github', ${deliveryId}, ${repository?.organization_id ?? null}, ${eventType}, ${createHash("sha256").update(payload).digest("hex")}, ${repository ? "accepted" : "unmatched"}) ON CONFLICT DO NOTHING RETURNING delivery_id`;
    if (inserted.length === 0) return Response.json({ accepted: true, duplicate: true });
    if (repository) await sql`INSERT INTO outbox_events (organization_id, topic, aggregate_type, aggregate_id, payload, idempotency_key) VALUES (${repository.organization_id}, ${`github.${eventType}`}, 'webhook_delivery', ${randomUUID()}, ${sql.json({ deliveryId, eventType })}, ${`github:${deliveryId}`})`;
    return Response.json({ accepted: true, matched: Boolean(repository) }, { status: 202 });
  } catch (error) { return apiError(error); }
}
