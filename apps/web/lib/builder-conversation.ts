import "server-only";
import { z } from "zod";
import { createInferenceProvider, resolvePlanningModel, type ConversationMessage } from "@autera/ai-gateway";
import { database } from "@autera/database";
import { redactSecrets } from "@autera/security";
import { loadBuilderChat } from "@/lib/builder-history";
import { isGreeting } from "@/lib/builder-greeting";

const estimate = 50_000;
const chatReply = z.string().trim().min(1).max(7000);

export async function replyToBuilder(userId: string, organizationId: string, chatId: string, turnId: string, prompt: string) {
  if (isGreeting(prompt)) {
    return Response.json({ reply: "Hi! How can I help you today?" });
  }
  const provider = createInferenceProvider();
  const model = resolvePlanningModel();
  if (!provider.isConfigured() || !model) {
    return Response.json({ error: { message: "Your prompt was saved. Configure an AI provider and model to get a reply." } }, { status: 503 });
  }
  const chat = await loadBuilderChat(userId, chatId);
  if (!chat) return Response.json({ error: { message: "Chat not found." } }, { status: 404 });
  const sql = database();
  const budgetDate = await sql.begin(async transaction => {
    await transaction`
      INSERT INTO budget_accounts (organization_id, period_start, period_type, limit_micros)
      SELECT id, CURRENT_DATE, 'daily', daily_budget_micros FROM organizations WHERE id=${organizationId}
      ON CONFLICT DO NOTHING
    `;
    const [account] = await transaction<Array<{ day: string }>>`
      UPDATE budget_accounts SET reserved_micros=reserved_micros+${estimate}, version=version+1
      WHERE organization_id=${organizationId} AND period_start=CURRENT_DATE AND period_type='daily'
        AND limit_micros-consumed_micros-reserved_micros>=${estimate}
      RETURNING period_start::text AS day
    `;
    if (!account) return undefined;
    await transaction`INSERT INTO budget_ledger (organization_id, kind, amount_micros, idempotency_key)
      VALUES (${organizationId}, 'reservation', ${estimate}, ${"chat:" + turnId + ":reserve"})`;
    return account.day;
  });
  if (!budgetDate) return Response.json({ error: { message: "Your organization does not have enough daily budget for a chat reply." } }, { status: 409 });

  const context = chat.turns.filter(turn => turn.id !== turnId && turn.mode === "chat" && turn.status === "success").slice(-6)
    .flatMap((turn): ConversationMessage[] => turn.reply ? [
      { role: "user", content: turn.prompt.slice(0, 1200) },
      { role: "assistant", content: turn.reply.slice(0, 1200) },
    ] : []);
  let reply: string;
  let usage;
  try {
    const result = await provider.generateText({
      model,
      maxTokens: 1500,
      system: "You are Autera's conversational assistant. Reply directly in the user's language, in a natural and concise style. Use plain text and short paragraphs. Match the detail to the question. You do not have execution tools. Only suggest Plan workflow if the user specifically asks to create tasks in Autera.",
      messages: [...context, { role: "user", content: redactSecrets(prompt) }],
    });
    reply = chatReply.parse(result.value.slice(0, 7000));
    usage = result.usage;
  } catch {
    await sql.begin(async transaction => {
      await transaction`UPDATE budget_accounts SET reserved_micros=reserved_micros-${estimate}, version=version+1
        WHERE organization_id=${organizationId} AND period_start=${budgetDate}::date AND period_type='daily'`;
      await transaction`INSERT INTO budget_ledger (organization_id, kind, amount_micros, idempotency_key)
        VALUES (${organizationId}, 'release', ${estimate}, ${"chat:" + turnId + ":release"})`;
    });
    return Response.json({ error: { message: "The AI provider could not produce a reply. Check its configuration and try again." } }, { status: 502 });
  }
  await sql.begin(async transaction => {
    await transaction`UPDATE budget_accounts SET reserved_micros=reserved_micros-${estimate}, consumed_micros=consumed_micros+${estimate}, version=version+1
      WHERE organization_id=${organizationId} AND period_start=${budgetDate}::date AND period_type='daily'`;
    await transaction`INSERT INTO budget_ledger (organization_id, kind, amount_micros, token_usage, provider_reported, idempotency_key)
      VALUES (${organizationId}, 'consumption', ${estimate}, ${transaction.json({ ...usage })}, false, ${"chat:" + turnId + ":consume"})`;
  });
  return Response.json({ reply });
}
