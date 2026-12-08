"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { database } from "@autera/database";
import { readSession } from "@/lib/session";

const NoteSchema = z.object({
  organizationId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(10).max(10_000),
});

export async function saveKnowledgeNote(form: FormData) {
  const session = await readSession();
  if (!session) redirect("/login");
  const parsed = NoteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/app/knowledge?notice=invalid");
  const { organizationId, title, body } = parsed.data;
  const hash = createHash("sha256").update(body).digest("hex");

  let outcome: "saved" | "duplicate" | "forbidden" | "unavailable";
  try {
    outcome = await database().begin(async transaction => {
      const [membership] = await transaction<Array<{ role: string }>>`
        SELECT role FROM organization_memberships WHERE organization_id=${organizationId}
          AND user_id=${session.userId} FOR SHARE
      `;
      if (!membership || !["owner", "administrator", "developer"].includes(membership.role)) return "forbidden";
      const [source] = await transaction<Array<{ id: string }>>`
        INSERT INTO knowledge_sources (organization_id, title, source_type, content_hash, version, status)
        VALUES (${organizationId}, ${title}, 'note', ${hash}, 1, 'indexed')
        ON CONFLICT (organization_id, content_hash) DO NOTHING RETURNING id
      `;
      if (!source) return "duplicate";
      await transaction`
        INSERT INTO knowledge_chunks (organization_id, source_id, ordinal, content, source_location)
        VALUES (${organizationId}, ${source.id}, 0, ${body}, '{"type":"manual_note"}'::jsonb)
      `;
      await transaction`
        INSERT INTO audit_events (organization_id, actor_type, actor_id, action, target_type, target_id, decision, trace_id)
        VALUES (${organizationId}, 'user', ${session.userId}, 'knowledge.note.create', 'knowledge_source', ${source.id}, 'allowed', gen_random_uuid())
      `;
      return "saved";
    });
  } catch (error) {
    console.error("Knowledge note write failed", { name: error instanceof Error ? error.name : "Unknown error" });
    outcome = "unavailable";
  }
  redirect(`/app/knowledge?notice=${outcome}`);
}
