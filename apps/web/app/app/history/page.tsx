import Link from "next/link";
import { database } from "@autera/database";
import { readSession } from "@/lib/session";

type Revision = {
  id: string;
  kind: string;
  title: string;
  organization: string;
  reference: string;
  parent: string | null;
  detail: string | null;
  created_at: Date;
};

export default async function HistoryPage() {
  const session = await readSession();
  if (!session) return null;

  let revisions: Revision[] | undefined;
  try {
    revisions = await database()<Revision[]>`
      WITH visible AS (
        SELECT o.id, o.name FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id
        WHERE m.user_id=${session.userId}
      )
      SELECT * FROM (
        SELECT 'factory:' || f.id AS id, 'Factory configuration' AS kind, 'v' || f.semantic_version AS title,
          o.name AS organization, f.content_hash AS reference, parent.content_hash AS parent, f.change_description AS detail, f.created_at
        FROM factory_versions f JOIN visible o ON o.id=f.organization_id
        LEFT JOIN factory_versions parent ON parent.id=f.parent_id AND parent.organization_id=o.id
        UNION ALL
        SELECT 'workflow:' || w.objective_id, 'Workflow plan', obj.title, o.name, w.content_hash, f.content_hash,
          concat_ws(' · ', w.snapshot->>'model', w.snapshot->>'codeRevision', left(w.snapshot->'plan'->>'summary', 1200)), w.created_at
        FROM workflow_revisions w JOIN visible o ON o.id=w.organization_id
        JOIN objectives obj ON obj.id=w.objective_id AND obj.organization_id=o.id
        JOIN factory_versions f ON f.id=w.factory_version_id AND f.organization_id=o.id
        UNION ALL
        SELECT 'artifact:' || a.id, 'Recorded artifact', a.kind, o.name, a.content_hash, a.session_id::text, a.media_type, a.created_at
        FROM artifacts a JOIN visible o ON o.id=a.organization_id
        UNION ALL
        SELECT 'session:' || s.id, 'Agent session', t.title, o.name, s.trace_id::text, f.content_hash, s.provider || ' · ' || s.status, s.started_at
        FROM agent_sessions s JOIN visible o ON o.id=s.organization_id
        JOIN tasks t ON t.id=s.task_id AND t.organization_id=o.id
        JOIN factory_versions f ON f.id=s.factory_version_id AND f.organization_id=o.id
        UNION ALL
        SELECT 'check:' || r.id, 'Verification commit', r.check_key, o.name, r.candidate_commit, r.base_commit, r.status, r.created_at
        FROM verification_results r JOIN visible o ON o.id=r.organization_id WHERE r.candidate_commit IS NOT NULL
      ) history ORDER BY created_at DESC, id DESC LIMIT 100
    `;
  } catch (error) {
    console.error("Version history unavailable", { name: error instanceof Error ? error.name : "Unknown error" });
  }

  return <main className="page workspace-detail">
    <header className="page-head">
      <div><h1>Version history</h1><p>Trace saved workflow plans, factory behavior, and recorded agent or code evidence.</p></div>
      <Link className="button secondary" href="/app/evolution">Evolution Lab</Link>
    </header>
    {!revisions ? <p role="status" className="notice">Could not load version history.</p> : <section className="card workspace-record-group">
      <div className="card-head"><h2>Recent records</h2><span className="tag">{revisions.length} shown</span></div>
      {revisions.length === 0 && <div className="empty"><p>Records appear here as you create an organization, save a workflow plan, or record agent work.</p></div>}
      {revisions.map(revision => <details key={revision.id} className="workspace-record">
        <summary><span><strong>{revision.title}</strong><small>{revision.organization}</small></span><span className="tag">{revision.kind}</span></summary>
        <dl>
          <div><dt>Reference</dt><dd className="mono">{revision.reference}</dd></div>
          {revision.parent && <div><dt>Related reference</dt><dd className="mono">{revision.parent}</dd></div>}
          {revision.detail && <div><dt>Details</dt><dd>{revision.detail}</dd></div>}
          <div><dt>Recorded</dt><dd>{revision.created_at.toISOString()}</dd></div>
        </dl>
      </details>)}
    </section>}
  </main>;
}
