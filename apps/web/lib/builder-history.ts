import "server-only";
import { database } from "@autera/database";
import { redactSecrets } from "@autera/security";

export type ChatLink = { id: string; title: string; updatedAt: Date | string };
type ChatTurn = { id: string; prompt: string; reply: string | null; status: "pending" | "success" | "error"; mode: "chat" | "plan" };

export function listBuilderChats(userId: string) {
  return database()<ChatLink[]>`
    SELECT c.id, c.title, c.updated_at AS "updatedAt"
    FROM builder_chats c JOIN organization_memberships m ON m.organization_id=c.organization_id AND m.user_id=c.user_id
    WHERE c.user_id=${userId} ORDER BY c.updated_at DESC, c.id LIMIT 80
  `;
}

export async function loadBuilderChat(userId: string, chatId: string) {
  const sql = database();
  const [chat] = await sql<Array<{ id: string; name: string; title: string; organization_id: string }>>`
    SELECT c.id, c.title, c.organization_id, o.name FROM builder_chats c
    JOIN organizations o ON o.id=c.organization_id
    JOIN organization_memberships m ON m.organization_id=c.organization_id AND m.user_id=c.user_id
    WHERE c.user_id=${userId} AND c.id=${chatId}
  `;
  if (!chat) return undefined;
  const turns = await sql<ChatTurn[]>`
    SELECT t.id::text, t.prompt, t.reply, t.status, t.mode
    FROM builder_chat_turns t JOIN builder_chats c ON c.id=t.chat_id
    JOIN organization_memberships m ON m.organization_id=c.organization_id AND m.user_id=c.user_id
    WHERE c.user_id=${userId} AND c.id=${chatId} ORDER BY t.id DESC LIMIT 100
  `;
  return { ...chat, turns: turns.reverse() };
}

export async function beginBuilderTurn(userId: string, chatId: string, organizationId: string, requestKey: string, statement: string, mode: ChatTurn["mode"]) {
  const prompt = redactSecrets(statement).slice(0, 8000);
  // Keep the original request out of the history if redaction reduces it below the minimum.
  const savedPrompt = prompt.length >= 2 ? prompt : "[Prompt omitted after redaction]";
  const title = savedPrompt.replace(/\s+/g, " ").slice(0, 76);
  return database().begin(async transaction => {
    const [membership] = await transaction<Array<{ role: string }>>`
      SELECT role FROM organization_memberships WHERE organization_id=${organizationId} AND user_id=${userId} FOR SHARE
    `;
    if (!membership || !["owner", "administrator", "developer"].includes(membership.role)) return undefined;
    await transaction`
      INSERT INTO builder_chats (id, user_id, organization_id, title)
      VALUES (${chatId}, ${userId}, ${organizationId}, ${title}) ON CONFLICT (id) DO NOTHING
    `;
    const [chat] = await transaction<Array<{ id: string }>>`
      SELECT id FROM builder_chats WHERE id=${chatId} AND user_id=${userId} AND organization_id=${organizationId} FOR UPDATE
    `;
    if (!chat) return undefined;
    const [turn] = await transaction<ChatTurn[]>`
      INSERT INTO builder_chat_turns (chat_id, request_key, prompt, mode) VALUES (${chatId}, ${requestKey}, ${savedPrompt}, ${mode})
      ON CONFLICT (chat_id, request_key) DO NOTHING RETURNING id::text, prompt, reply, status, mode
    `;
    if (turn) {
      await transaction`UPDATE builder_chats SET updated_at=now() WHERE id=${chatId}`;
      return { turn, replay: false };
    }
    const [existing] = await transaction<ChatTurn[]>`
      SELECT id::text, prompt, reply, status, mode FROM builder_chat_turns WHERE chat_id=${chatId} AND request_key=${requestKey}
    `;
    return existing ? { turn: existing, replay: true } : undefined;
  });
}

export async function finishBuilderTurn(chatId: string, turnId: string, status: "success" | "error", reply: string) {
  const safeReply = redactSecrets(reply).slice(0, 8000);
  await database()`
    UPDATE builder_chat_turns SET status=${status}, reply=${safeReply}
    WHERE chat_id=${chatId} AND id=${turnId} AND status='pending'
  `;
  return safeReply;
}
