import { redirect } from "next/navigation";
import { database } from "@autera/database";
import { StudioShell } from "@/components/studio-shell";
import { readSession } from "@/lib/session";

export default async function ApplicationLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession(); if (!session) redirect("/login");
  let name: string | undefined;
  try { const [row] = await database()<Array<{ name: string }>>`SELECT o.name FROM organizations o JOIN organization_memberships m ON m.organization_id = o.id WHERE m.user_id = ${session.userId} ORDER BY o.created_at LIMIT 1`; name = row?.name ?? name; } catch { /* configuration state is rendered by page */ }
  return <StudioShell organizationName={name}>{children}</StudioShell>;
}
