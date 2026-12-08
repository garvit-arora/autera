import Link from "next/link";
import { notFound } from "next/navigation";
import { database } from "@autera/database";
import { createInferenceProvider, resolvePlanningModel } from "@autera/ai-gateway";
import { readSession } from "@/lib/session";

const sections = {
  repositories: { title: "Repositories", columns: ["Repository","Organization","Default branch","Status"] },
  knowledge: { title: "Knowledge", columns: ["Source","Organization","Type","Status"] },
  verification: { title: "Verification", columns: ["Check","Organization","Type","Result"] },
  approvals: { title: "Approvals", columns: ["Action","Organization","Risk","Status"] },
  budget: { title: "Budget", columns: ["Period", "Organization", "Used / limit", "Reserved"] },
  settings: { title: "Settings", columns: ["Setting", "Value", "Model", "Status"] },
};
type Section = keyof typeof sections;
type Row = { id: string; label: string; organization: string; detail: string; status: string };

async function readRows(section: Section, userId: string): Promise<Row[]> {
  const sql = database();
  switch (section) {
    case "repositories":
      return sql<Row[]>`
        SELECT r.id, r.owner || '/' || r.name AS label, o.name AS organization, r.default_branch AS detail, r.status AS status
        FROM repositories r JOIN organizations o ON o.id = r.organization_id
        JOIN organization_memberships m ON m.organization_id = o.id
        WHERE m.user_id = ${userId} ORDER BY r.updated_at DESC LIMIT 100
      `;
    case "knowledge":
      return sql<Row[]>`
        SELECT r.id, r.title AS label, o.name AS organization, r.source_type AS detail, r.status AS status
        FROM knowledge_sources r JOIN organizations o ON o.id = r.organization_id
        JOIN organization_memberships m ON m.organization_id = o.id
        WHERE m.user_id = ${userId} ORDER BY r.created_at DESC LIMIT 100
      `;
    case "verification":
      return sql<Row[]>`
        SELECT r.id, r.check_key AS label, o.name AS organization, r.check_type AS detail, r.status AS status
        FROM verification_results r JOIN organizations o ON o.id = r.organization_id
        JOIN organization_memberships m ON m.organization_id = o.id
        WHERE m.user_id = ${userId} ORDER BY r.created_at DESC LIMIT 100
      `;
    case "approvals":
      return sql<Row[]>`
        SELECT r.id, r.action AS label, o.name AS organization, r.risk AS detail, r.status::text AS status
        FROM approvals r JOIN organizations o ON o.id = r.organization_id
        JOIN organization_memberships m ON m.organization_id = o.id
        WHERE m.user_id = ${userId} ORDER BY r.created_at DESC LIMIT 100
      `;
    case "budget":
      return sql<Row[]>`
        SELECT o.id::text || ':' || b.period_start::text || ':' || b.period_type AS id,
          b.period_type || ' · ' || b.period_start::text AS label, o.name AS organization,
          '$' || round(b.consumed_micros / 1000000.0, 2)::text || ' / $' || round(b.limit_micros / 1000000.0, 2)::text AS detail,
          '$' || round(b.reserved_micros / 1000000.0, 2)::text AS status
        FROM budget_accounts b JOIN organizations o ON o.id = b.organization_id
        JOIN organization_memberships m ON m.organization_id = o.id
        WHERE m.user_id = ${userId} ORDER BY b.period_start DESC LIMIT 100
      `;
    case "settings": {
      const provider = createInferenceProvider();
      const model = resolvePlanningModel();
      const profile = await sql<Row[]>`
        SELECT id::text, 'Account email' AS label, email AS organization, '' AS detail,
          CASE WHEN usage_policies_accepted_at IS NOT NULL THEN 'Policies accepted' ELSE 'No acceptance recorded' END AS status
        FROM users WHERE id = ${userId}
      `;
      return [...profile, { id: "ai", label: "AI inference", organization: provider.kind, detail: model ?? "", status: provider.isConfigured() && model ? "Configured" : "Needs setup" }];
    }
  }
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section: key } = await params;
  if (!Object.hasOwn(sections, key)) notFound();
  const section = key as Section;
  const view = sections[section];
  const session = await readSession();
  if (!session) return null;

  let rows: Row[] | undefined;
  try { rows = await readRows(section, session.userId); } catch { /* Distinguish unavailable data from an empty result. */ }

  return <main className="page">
    <header className="page-head">
      <h1>{view.title}</h1>
      {section === "settings" && <Link className="button secondary" href="/docs#local-ai">AI setup</Link>}
    </header>
    <section className="card">
      {!rows ? <div className="empty" role="status">Could not load these records. Try again shortly.</div>
        : rows.length === 0 ? <div className="empty"><p>No records have been saved for your organizations yet.</p></div>
          : <div className="table-wrap"><table className="data-table">
            <thead><tr>{view.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.label}</strong></td><td>{row.organization}</td><td>{row.detail || "—"}</td><td>{row.status}</td></tr>)}</tbody>
          </table></div>}
    </section>
  </main>;
}
