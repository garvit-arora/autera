import "server-only";
import { database } from "@autera/database";
import { createInferenceProvider, resolvePlanningModel } from "@autera/ai-gateway";
import { redactSecrets } from "@autera/security";

export type WorkspaceRow = {
  id: string;
  title: string;
  organization?: string;
  status?: string;
  details: Array<[string, string]>;
};

export const workspacePages = {
  knowledge: {
    title: "Knowledge",
    description: "Find saved source material and see where it came from.",
    empty: "No sources match this view.",
    hint: "Sources and indexed passages will appear here as they are saved to an organization.",
  },
  verification: {
    title: "Verification",
    description: "Compare task requirements with the checks and evidence that were recorded.",
    empty: "No checks have been recorded.",
    hint: "Create an objective to see proposed requirements. Check results appear after a verification run records them.",
  },
  repositories: {
    title: "Repositories",
    description: "Review the GitHub repositories registered to your organizations.",
    empty: "No repositories are registered.",
    hint: "A repository appears here once its GitHub integration has registered it.",
  },
  approvals: {
    title: "Approvals",
    description: "Review recorded requests, risk, expiry, and decision history.",
    empty: "No approval requests are recorded.",
    hint: "An approval appears here when a workflow requests authorization for an action.",
  },
  budget: {
    title: "Budget",
    description: "See spending limits, reservations, and the ledger behind them.",
    empty: "No budget accounts are available.",
    hint: "Set a daily budget during organization setup.",
  },
  settings: {
    title: "Settings",
    description: "Review your account, workspace roles, and inference configuration.",
    empty: "No settings were found for your account.",
    hint: "Sign in again or check that the database is available.",
  },
} as const;

export type WorkspacePage = keyof typeof workspacePages;
export type WorkspaceGroup = { title: string; rows: WorkspaceRow[]; empty?: string };
const date = (value: Date | null) => value ? value.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "—";
const usd = (micro: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 6 }).format(Number(micro) / 1_000_000);
const text = (value: string | null) => value ? redactSecrets(value).slice(0, 2000) : "—";

export async function readWorkspaceRecords(page: WorkspacePage, userId: string, query: string): Promise<WorkspaceGroup[]> {
  const sql = database();
  switch (page) {
    case "knowledge": {
      const rows = await sql<Array<{ id: string; title: string; organization: string; source_type: string; status: string; version: number; authority: number; created_at: Date; count: string; excerpt: string | null }>>`
        SELECT s.id, s.title, o.name AS organization, s.source_type, s.status, s.version, s.authority, s.created_at,
          (SELECT count(*)::text FROM knowledge_chunks c WHERE c.source_id=s.id AND c.organization_id=o.id) AS count,
          (SELECT left(c.content, 320) FROM knowledge_chunks c WHERE c.source_id=s.id AND c.organization_id=o.id
             ORDER BY (c.search_vector @@ websearch_to_tsquery('english', ${query})) DESC, c.ordinal LIMIT 1) AS excerpt
        FROM knowledge_sources s JOIN organizations o ON o.id=s.organization_id
        JOIN organization_memberships m ON m.organization_id=o.id
        WHERE m.user_id=${userId} AND (${query}='' OR strpos(lower(s.title), lower(${query})) > 0 OR EXISTS (
          SELECT 1 FROM knowledge_chunks c WHERE c.source_id=s.id AND c.organization_id=o.id
            AND c.search_vector @@ websearch_to_tsquery('english', ${query})
        ))
        ORDER BY s.created_at DESC LIMIT 100
      `;
      return [{ title: "Sources", rows: rows.map(row => ({
        id: row.id, title: row.title, organization: row.organization, status: row.status,
        details: [["Source type", row.source_type], ["Version", String(row.version)], ["Authority score", String(row.authority)], ["Indexed passages", row.count], ["Saved", date(row.created_at)], ["Passage preview", text(row.excerpt)]],
      })) }];
    }
    case "verification": {
      const [requirements, plans, results] = await Promise.all([
        sql<Array<{ id: string; title: string; organization: string; kind: string; procedure: string | null; required: string | null }>>`
          SELECT t.id::text || ':' || v.ordinal AS id, t.title, o.name AS organization, v.requirement->>'type' AS kind,
            v.requirement->>'procedure' AS procedure, v.requirement->>'required' AS required
          FROM tasks t JOIN organizations o ON o.id=t.organization_id
          JOIN organization_memberships m ON m.organization_id=o.id
          CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(t.verification_requirements)='array'
            THEN t.verification_requirements ELSE '[]'::jsonb END) WITH ORDINALITY AS v(requirement, ordinal)
          WHERE m.user_id=${userId} ORDER BY t.created_at DESC, v.ordinal LIMIT 100
        `,
        sql<Array<{ id: string; title: string; organization: string; version: number; created_at: Date; count: number; approvals: number }>>`
          SELECT p.id, t.title, o.name AS organization, p.version, p.created_at,
            CASE WHEN jsonb_typeof(p.checks)='array' THEN jsonb_array_length(p.checks) ELSE 0 END AS count,
            CASE WHEN jsonb_typeof(p.required_approvals)='array' THEN jsonb_array_length(p.required_approvals) ELSE 0 END AS approvals
          FROM verification_plans p JOIN organizations o ON o.id=p.organization_id
          JOIN organization_memberships m ON m.organization_id=o.id
          JOIN tasks t ON t.id=p.task_id AND t.organization_id=o.id
          WHERE m.user_id=${userId} ORDER BY p.created_at DESC LIMIT 100
        `,
        sql<Array<{ id: string; title: string; organization: string; check_key: string; check_type: string; procedure: string; expected: string; actual: string; status: string; duration_ms: number | null; created_at: Date; evidence: string | null }>>`
          SELECT r.id, t.title, o.name AS organization, r.check_key, r.check_type, left(r.procedure, 2000) AS procedure,
            left(r.expected, 2000) AS expected, left(r.actual, 2000) AS actual, r.status, r.duration_ms, r.created_at, a.content_hash AS evidence
          FROM verification_results r JOIN organizations o ON o.id=r.organization_id
          JOIN organization_memberships m ON m.organization_id=o.id
          JOIN verification_plans p ON p.id=r.plan_id AND p.organization_id=o.id
          JOIN tasks t ON t.id=p.task_id AND t.organization_id=o.id
          LEFT JOIN artifacts a ON a.id=r.evidence_artifact_id AND a.organization_id=o.id
          WHERE m.user_id=${userId} ORDER BY r.created_at DESC LIMIT 100
        `,
      ]);
      return [
        { title: "Proposed requirements", empty: "No task verification requirements have been proposed.", rows: requirements.map(r => ({ id: r.id, title: r.title, organization: r.organization, status: r.required === "true" ? "Required" : "Proposed", details: [["Check type", r.kind ?? "—"], ["Procedure", text(r.procedure)]] })) },
        { title: "Verification plans", empty: "No verification plans have been saved.", rows: plans.map(r => ({ id: r.id, title: r.title, organization: r.organization, status: "Version " + r.version, details: [["Checks", String(r.count)], ["Required approvals", String(r.approvals)], ["Recorded", date(r.created_at)]] })) },
        { title: "Recorded results", empty: "No verification runs have published results.", rows: results.map(r => ({ id: r.id, title: r.check_key, organization: r.organization, status: r.status, details: [["Task", r.title], ["Check type", r.check_type], ["Procedure", text(r.procedure)], ["Expected", text(r.expected)], ["Actual", text(r.actual)], ["Duration", r.duration_ms === null ? "—" : r.duration_ms + " ms"], ["Evidence hash", text(r.evidence)], ["Recorded", date(r.created_at)]] })) },
      ];
    }
    case "repositories": {
      const rows = await sql<Array<{ id: string; title: string; organization: string; status: string; default_branch: string; installation: boolean; updated_at: Date }>>`
        SELECT r.id, r.owner || '/' || r.name AS title, o.name AS organization, r.status,
          r.default_branch, r.installation_id IS NOT NULL AS installation, r.updated_at
        FROM repositories r JOIN organizations o ON o.id=r.organization_id
        JOIN organization_memberships m ON m.organization_id=o.id
        WHERE m.user_id=${userId} ORDER BY r.updated_at DESC LIMIT 100
      `;
      return [{ title: "Registered repositories", rows: rows.map(r => ({ id: r.id, title: r.title, organization: r.organization, status: r.status, details: [["Provider", "GitHub"], ["Default branch", r.default_branch], ["App installation recorded", r.installation ? "Yes" : "No"], ["Updated", date(r.updated_at)]] })) }];
    }
    case "approvals": {
      const rows = await sql<Array<{ id: string; action: string; organization: string; status: string; risk: string; approval_type: string; requested_by_type: string; expires_at: Date; created_at: Date; decided_at: Date | null; decision_reason: string | null }>>`
        SELECT a.id, a.action, o.name AS organization, a.status, a.risk, a.approval_type, a.requested_by_type,
          a.expires_at, a.created_at, a.decided_at, left(a.decision_reason, 2000) AS decision_reason
        FROM approvals a JOIN organizations o ON o.id=a.organization_id
        JOIN organization_memberships m ON m.organization_id=o.id
        WHERE m.user_id=${userId} ORDER BY a.created_at DESC LIMIT 100
      `;
      return [{ title: "Requests and decisions", rows: rows.map(r => ({ id: r.id, title: r.action, organization: r.organization, status: r.status, details: [["Request type", r.approval_type], ["Risk", r.risk], ["Requested by", r.requested_by_type], ["Created", date(r.created_at)], ["Expires", date(r.expires_at)], ["Decision time", date(r.decided_at)], ["Decision reason", text(r.decision_reason)]] })) }];
    }
    case "budget": {
      const [accounts, ledger] = await Promise.all([
        sql<Array<{ id: string; organization: string; start: string; period_type: string; spending_limit: string; spent: string; reserved: string; available: string }>>`
          SELECT o.id::text || ':' || b.period_type || ':' || b.period_start::text AS id, o.name AS organization,
            b.period_start::text AS start, b.period_type, b.limit_micros::text AS spending_limit, b.consumed_micros::text AS spent,
            b.reserved_micros::text AS reserved, (b.limit_micros-b.consumed_micros-b.reserved_micros)::text AS available
          FROM budget_accounts b JOIN organizations o ON o.id=b.organization_id
          JOIN organization_memberships m ON m.organization_id=o.id
          WHERE m.user_id=${userId} ORDER BY b.period_start DESC LIMIT 100
        `,
        sql<Array<{ id: string; organization: string; kind: string; amount: string; provider_reported: boolean; created_at: Date }>>`
          SELECT l.id, o.name AS organization, l.kind, l.amount_micros::text AS amount, l.provider_reported, l.created_at
          FROM budget_ledger l JOIN organizations o ON o.id=l.organization_id
          JOIN organization_memberships m ON m.organization_id=o.id
          WHERE m.user_id=${userId} ORDER BY l.created_at DESC LIMIT 100
        `,
      ]);
      return [
        { title: "Budget accounts", rows: accounts.map(r => ({ id: r.id, title: r.period_type + " · " + r.start, organization: r.organization, status: usd(r.available) + " available", details: [["Limit", usd(r.spending_limit)], ["Consumed", usd(r.spent)], ["Reserved", usd(r.reserved)]] })) },
        { title: "Recent ledger entries", empty: "No ledger entries have been recorded.", rows: ledger.map(r => ({ id: r.id, title: r.kind, organization: r.organization, status: usd(r.amount), details: [["Provider-reported cost", r.provider_reported ? "Yes" : "No"], ["Recorded", date(r.created_at)]] })) },
      ];
    }
    case "settings": {
      const [profiles, memberships] = await Promise.all([
        sql<Array<{ id: string; name: string; email: string; github_username: string | null; usage_policies_accepted_at: Date | null }>>`
          SELECT id, name, email, github_username, usage_policies_accepted_at FROM users WHERE id=${userId}
        `,
        sql<Array<{ id: string; name: string; slug: string; role: string; max_concurrent_workers: number }>>`
          SELECT o.id, o.name, o.slug, m.role, o.max_concurrent_workers FROM organizations o
          JOIN organization_memberships m ON m.organization_id=o.id WHERE m.user_id=${userId} ORDER BY o.name
        `,
      ]);
      const provider = createInferenceProvider();
      const model = resolvePlanningModel();
      return [
        { title: "Account", rows: profiles.map(r => ({ id: r.id, title: r.name, details: [["Email", r.email], ["GitHub username", r.github_username ?? "—"], ["Policy acceptance", date(r.usage_policies_accepted_at)]] })) },
        { title: "Organization membership", empty: "You do not belong to an organization yet.", rows: memberships.map(r => ({ id: r.id, title: r.name, status: r.role, details: [["Slug", r.slug], ["Parallel worker limit", String(r.max_concurrent_workers)]] })) },
        { title: "Inference", rows: [{ id: "ai", title: provider.kind, status: provider.isConfigured() && model ? "Configured" : "Needs setup", details: [["Planning model", model ?? "Not selected"], ["Configuration source", "Server environment"]] }] },
      ];
    }
  }
}
