import { database } from "@autera/database";
import { readSession } from "@/lib/session";
import { ProductBuilder } from "@/components/product-builder";

export default async function ProductBuilderPage() {
  const session = await readSession();
  if (!session) return null;
  let organizations: Array<{ id: string; name: string }> = [];
  try {
    organizations = await database()<Array<{ id: string; name: string }>>`
      SELECT o.id, o.name FROM organizations o
      JOIN organization_memberships m ON m.organization_id = o.id
      WHERE m.user_id = ${session.userId} ORDER BY o.created_at`;
  } catch { /* The client renders a truthful setup state. */ }
  return <ProductBuilder organizations={organizations}/>;
}
