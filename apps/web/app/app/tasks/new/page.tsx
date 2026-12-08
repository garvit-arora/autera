import { redirect } from "next/navigation";
import { database } from "@autera/database";
import { ObjectiveForm } from "@/components/objective-form";
import { readSession } from "@/lib/session";

export default async function NewObjectivePage() {
  const session = await readSession(); if (!session) redirect("/login");
  let organizations: Array<{ id: string; name: string }> = [];
  try { organizations = await database()<Array<{ id: string; name: string }>>`SELECT o.id, o.name FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id WHERE m.user_id=${session.userId} AND m.role IN ('owner','administrator','developer') ORDER BY o.name`; } catch { /* form will explain through empty state */ }
  return <main className="page"><div className="page-head"><div><span className="eyebrow">Objective compiler</span><h1>Create engineering work</h1><p>The AI Gateway produces structured tasks; Autera validates dependencies, policy and budget before persistence.</p></div></div><article className="card"><div className="card-body">{organizations.length ? <ObjectiveForm organizations={organizations} /> : <div className="empty"><div><strong>No writable organization</strong><p>Create an organization or ask an owner for developer access.</p></div></div>}</div></article></main>;
}
