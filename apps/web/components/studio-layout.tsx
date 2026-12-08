import { redirect } from "next/navigation";
import { listBuilderChats, type ChatLink } from "@/lib/builder-history";
import { StudioShell } from "@/components/studio-shell";
import { readSession } from "@/lib/session";

export async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) redirect("/login");

  let chats: ChatLink[] | undefined;
  try {
    chats = await listBuilderChats(session.userId);
  } catch {
    // Show an unavailable history state.
  }

  return <StudioShell chats={chats?.map(chat => ({ ...chat, updatedAt: new Date(chat.updatedAt).toISOString() }))} accountName={session.name}>{children}</StudioShell>;
}
