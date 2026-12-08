import Link from "next/link";
import { notFound } from "next/navigation";
import { database } from "@autera/database";
import { readSession } from "@/lib/session";
import { readWorkspaceRecords, workspacePages, type WorkspaceGroup, type WorkspacePage } from "@/lib/workspace-records";
import { saveKnowledgeNote } from "./knowledge-actions";

const actions = {
  knowledge: ["/docs", "Knowledge documentation"],
  verification: ["/app/tasks", "Open Task Factory"],
  repositories: ["/architecture", "GitHub integration"],
  approvals: ["/app/evolution", "Open Evolution Lab"],
  budget: ["/onboarding", "Set up an organization"],
  settings: ["/docs#local-ai", "AI setup"],
} as const;

const knowledgeNotices: Record<string, string> = {
  saved: "Note saved and indexed.",
  duplicate: "That note content already exists in the selected organization.",
  forbidden: "You do not have permission to add notes to that organization.",
  invalid: "Check the organization, note title, and note text.",
  unavailable: "Could not save the note. Try again shortly.",
};

async function writableOrganizations(userId: string) {
  return database()<Array<{ id: string; name: string }>>`
    SELECT o.id, o.name FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id
    WHERE m.user_id=${userId} AND m.role IN ('owner', 'administrator', 'developer') ORDER BY o.name
  `;
}

function RecordGroup({ group, fallback }: { group: WorkspaceGroup; fallback: string }) {
  return <section className="card workspace-record-group">
    <div className="card-head">
      <h2>{group.title}</h2>
      <span className="tag">{group.rows.length === 100 ? "Latest 100" : `${group.rows.length} shown`}</span>
    </div>
    {group.rows.length ? <div className="workspace-record-list">
      {group.rows.map(row => <details key={row.id} className="workspace-record">
        <summary>
          <span><strong>{row.title}</strong>{row.organization && <small>{row.organization}</small>}</span>
          {row.status && <span className="tag">{row.status}</span>}
        </summary>
        <dl>{row.details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </details>)}
    </div> : <div className="empty"><p>{group.empty ?? fallback}</p></div>}
  </section>;
}

export default async function SectionPage({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string | string[]; notice?: string }>;
}) {
  const { section: key } = await params;
  if (!Object.hasOwn(workspacePages, key)) notFound();
  const section = key as WorkspacePage;
  const view = workspacePages[section];
  const session = await readSession();
  if (!session) return null;
  const { q, notice } = await searchParams;
  const query = section === "knowledge" && typeof q === "string" ? q.trim().slice(0, 120) : "";

  let groups: WorkspaceGroup[] | undefined;
  let writable: Array<{ id: string; name: string }> = [];
  try {
    [groups, writable] = await Promise.all([
      readWorkspaceRecords(section, session.userId, query),
      section === "knowledge" ? writableOrganizations(session.userId) : [],
    ]);
  }
  catch (error) { console.error("Workspace records unavailable", { section, name: error instanceof Error ? error.name : "Unknown error" }); }

  const [href, label] = actions[section];
  const empty = groups?.every(group => group.rows.length === 0);
  return <main className="page workspace-detail">
    <header className="page-head">
      <div><h1>{view.title}</h1><p>{view.description}</p></div>
      <Link className="button secondary" href={href}>{label}</Link>
    </header>
    {section === "knowledge" && <form method="get" className="workspace-search" action="/app/knowledge">
      <label htmlFor="knowledge-query">Search titles and passages</label>
      <div><input id="knowledge-query" name="q" type="search" defaultValue={query} maxLength={120} placeholder="Search knowledge"/>
        <button className="button" type="submit">Search</button>
        {query && <Link className="button secondary" href="/app/knowledge">Clear</Link>}
      </div>
    </form>}
    {section === "knowledge" && notice && Object.hasOwn(knowledgeNotices, notice) &&
      <p className="notice" role="status">{knowledgeNotices[notice]}</p>}
    {section === "knowledge" && writable.length > 0 && <details className="card workspace-record workspace-note-form">
      <summary><strong>Add a plain-text note</strong></summary>
      <form action={saveKnowledgeNote} className="onboarding-form card-body">
        <label>Organization<select name="organizationId" required>{writable.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label>
        <label>Title<input name="title" minLength={2} maxLength={160} required /></label>
        <label className="full">Note<textarea name="body" minLength={10} maxLength={10000} placeholder="Add a runbook, decision, or reference for your team." required /></label>
        <div className="onboarding-actions"><button className="button" type="submit">Save note</button></div>
      </form>
    </details>}
    {!groups ? <p className="notice" role="status">Could not load these records. Try again shortly.</p> : <>
      {empty && !query && <p className="workspace-record-note">{view.hint}</p>}
      {groups.map(group => <RecordGroup key={group.title} group={group} fallback={query ? "No sources match your search." : view.empty} />)}
    </>}
  </main>;
}
