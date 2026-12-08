import { database } from "@autera/database";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createInferenceProvider, resolvePlanningModel } from "@autera/ai-gateway";
import { readSession } from "@/lib/session";
import { ProductBuilder } from "@/components/product-builder";
import { loadBuilderChat } from "@/lib/builder-history";

export default async function ProductBuilderPage({ searchParams }: { searchParams: Promise<{ chat?: string }> }) {
  const session = await readSession();
  if (!session) return null;
  let organizations: Array<{ id: string; name: string }> = [];
  try {
    organizations = await database()<Array<{ id: string; name: string }>>`
      SELECT o.id, o.name FROM organizations o
      JOIN organization_memberships m ON m.organization_id = o.id
      WHERE m.user_id = ${session.userId} ORDER BY o.created_at`;
  } catch { /* The client renders a truthful setup state. */ }
  const { chat: selected } = await searchParams;
  let chat: Awaited<ReturnType<typeof loadBuilderChat>>;
  if (selected !== undefined) {
    if (!z.string().uuid().safeParse(selected).success) notFound();
    chat = await loadBuilderChat(session.userId, selected);
    if (!chat) notFound();
  }
  const provider = createInferenceProvider();
  return <ProductBuilder
    key={chat?.id ?? "new-chat"}
    organizations={chat ? [{ id: chat.organization_id, name: chat.name }] : organizations}
    chatId={chat?.id}
    initialTurns={chat?.turns ?? []}
    inferenceReady={provider.isConfigured() && Boolean(resolvePlanningModel())}
  />;
}
