import Link from "next/link";
import { Activity, CheckCircle2, FlaskConical } from "lucide-react";
import { database } from "@autera/database";
import { readSession } from "@/lib/session";

interface DashboardData { organizations: number; pendingTasks: number; runningTasks: number; spendMicros: bigint; factoryVersion: string | null; events: Array<{ event_type: string; created_at: Date; payload: unknown }> }
async function dashboardData(userId: string): Promise<DashboardData> {
  const sql = database();
  const [row] = await sql<Array<{ organizations: string; pending_tasks: string; running_tasks: string; spend_micros: string; factory_version: string | null }>>`
    SELECT count(DISTINCT o.id)::text organizations,
      count(DISTINCT t.id) FILTER (WHERE t.status IN ('queued','assigned','blocked'))::text pending_tasks,
      count(DISTINCT t.id) FILTER (WHERE t.status IN ('running','verifying'))::text running_tasks,
      COALESCE(sum(DISTINCT bl.amount_micros) FILTER (WHERE bl.kind='consumption'),0)::text spend_micros,
      max(fv.semantic_version) FILTER (WHERE fv.status='active') factory_version
    FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id
    LEFT JOIN tasks t ON t.organization_id=o.id LEFT JOIN budget_ledger bl ON bl.organization_id=o.id
    LEFT JOIN factory_versions fv ON fv.organization_id=o.id WHERE m.user_id=${userId}`;
  const events = await sql<Array<{ event_type: string; created_at: Date; payload: unknown }>>`SELECT e.event_type, e.created_at, e.payload FROM execution_events e JOIN organization_memberships m ON m.organization_id=e.organization_id WHERE m.user_id=${userId} ORDER BY e.sequence_id DESC LIMIT 6`;
  return { organizations: Number(row?.organizations ?? 0), pendingTasks: Number(row?.pending_tasks ?? 0), runningTasks: Number(row?.running_tasks ?? 0), spendMicros: BigInt(row?.spend_micros ?? 0), factoryVersion: row?.factory_version ?? null, events };
}
export default async function MissionControlPage() {
  const session = await readSession(); if (!session) return null;
  let data: DashboardData | null = null; let error: string | null = null;
  try { data = await dashboardData(session.userId); } catch (cause) { error = cause instanceof Error ? cause.message : "Database unavailable"; }
  return <main className="page"><div className="page-head"><div><span className="eyebrow">Mission Control</span><h1>Engineering operations</h1><p>Persisted factory state and evidence. No simulated activity.</p></div><Link className="button" href={data?.organizations ? "/app/tasks/new" : "/onboarding"}>{data?.organizations ? "New objective" : "Create organization"}</Link></div>
    {error && <div className="notice">Database is unconfigured or unavailable: {error}</div>}
    <section className="stats" aria-label="Factory summary"><div className="stat-card"><div className="stat-label">Active factory</div><div className="stat-value mono">{data?.factoryVersion ? `v${data.factoryVersion}` : "—"}</div><div className="stat-foot">immutable configuration</div></div><div className="stat-card"><div className="stat-label">Work in progress</div><div className="stat-value mono">{data ? data.runningTasks : "—"}</div><div className="stat-foot">running or verifying</div></div><div className="stat-card"><div className="stat-label">Pending tasks</div><div className="stat-value mono">{data ? data.pendingTasks : "—"}</div><div className="stat-foot">queued, assigned or blocked</div></div><div className="stat-card"><div className="stat-label">Recorded spend</div><div className="stat-value mono">{data ? `$${(Number(data.spendMicros) / 1_000_000).toFixed(2)}` : "—"}</div><div className="stat-foot">provider-reported + reconciled</div></div></section>
    <section className="dashboard-grid"><article className="card"><div className="card-head"><h2>Recent execution</h2><span className="tag">ledger</span></div><div className="card-body activity">{data?.events.length ? data.events.map((event, index) => <div className="activity-row" key={`${event.created_at.toISOString()}-${index}`}><span className="activity-icon"><Activity size={13}/></span><p>{event.event_type}<br/><span>Observable execution event</span></p><span className="mono">{event.created_at.toLocaleTimeString()}</span></div>) : <div className="empty"><div><strong>No execution evidence yet</strong><p>Compile an objective and dispatch a configured isolated worker. Activity will appear only after real events are persisted.</p></div></div>}</div></article>
      <div style={{ display: "grid", gap: 12 }}><article className="card"><div className="card-head"><h2>Verification</h2><CheckCircle2 size={15}/></div><div className="card-body"><div className="empty" style={{ minHeight: 120 }}><div><strong>No completed checks</strong><p>Verification outcomes will derive from worker evidence.</p></div></div></div></article><article className="card"><div className="card-head"><h2>Active experiments</h2><FlaskConical size={15}/></div><div className="card-body"><div className="empty" style={{ minHeight: 120 }}><div><strong>No experiment running</strong><p>Candidate comparisons require real benchmark runs.</p></div></div></div></article></div></section>
  </main>;
}
