import { redirect } from "next/navigation";
import { database } from "@autera/database";
import { StudioShell } from "@/components/studio-shell";
import { readSession } from "@/lib/session";

export async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) redirect("/login");

  let organizationName: string | undefined;
  try {
    const [organization] = await database()<Array<{ name: string }>>`
      SELECT o.name FROM organizations o
      JOIN organization_memberships m ON m.organization_id = o.id
      WHERE m.user_id = ${session.userId}
      ORDER BY o.created_at LIMIT 1
    `;
    organizationName = organization?.name;
  } catch {
    // Data-backed screens handle their own service availability.
  }

  return <StudioShell organizationName={organizationName} accountName={session.name}>{children}</StudioShell>;
}
