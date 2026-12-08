# Autera engineering instructions

## Product vision

Autera is autonomous engineering infrastructure: it converts authorized organizational objectives into bounded engineering work, recruits reusable AI employee configurations, executes in isolated workers, records observable evidence, verifies artifacts independently, controls product and factory releases, and improves the factory through measured, reversible experiments. It is not a chatbot or an IDE.

## Architectural boundaries

- `apps/web`: Next.js App Router UI, route handlers, authentication boundary.
- `packages/core`: domain types, state machines, invariants, errors.
- `packages/database`: PostgreSQL schema, migrations, repositories, transactions.
- `packages/ai-gateway`: provider-independent inference, accounting, retry and validation.
- `packages/runtime`: task compilation, workforce matching, durable jobs, execution ledger.
- `packages/evolution`: immutable factory versions, comparisons, experiments, promotion.
- `packages/security`: policy, RBAC, signatures, redaction and URL/path validation.
- `netlify/functions`: bounded scheduled/background dispatch only.
- `workers`: isolated execution contracts; never imported into the web runtime.
- `tests`: unit, integration, security and browser verification.

The web process is the control plane. Untrusted repository code runs only through an execution provider. PostgreSQL is authoritative for durable state; blobs hold large artifacts. External effects require policy evaluation and an audit record.

## Coding standards

- TypeScript strict mode; no unchecked `any` at trust boundaries.
- Validate inputs and model outputs with Zod.
- Prefer small domain services and explicit adapters over framework coupling.
- Use UTC timestamps, UUID primary keys, structured errors and JSON logs.
- Persist before dispatch. Treat delivery as at-least-once and handlers as idempotent.
- Comments explain constraints and decisions, not obvious syntax.

## Database conventions

- PostgreSQL and SQL migrations are the source of truth.
- Every organization-owned row has `organization_id`; repositories must scope every query.
- Use `timestamptz`, immutable factory snapshots, append-oriented ledger/audit rows.
- Use transactions for state transitions, outbox writes and budget reservations.
- Acquire jobs with `FOR UPDATE SKIP LOCKED`; leases can expire and be recovered.
- Never store raw integration secrets; encrypt server-side and log only fingerprints.

## Security rules

- Enforce membership and role server-side; frontend visibility is not authorization.
- Never execute repository code in Next.js/Netlify Functions.
- Never pass credentials into prompts or untrusted tools.
- Reject traversal, private-network URL access, invalid signatures and unknown actions.
- Factory evolution may change only allowlisted operational configuration, never security, permission, audit, credential or budget ceilings.
- Protected-branch merges and production/factory promotions require explicit policy authorization.

## Testing requirements

For changed behavior, run the narrowest relevant tests plus type checking. Critical invariants require unit/property tests. Persistence, concurrency, signatures and organization isolation require integration tests against PostgreSQL. A task can complete only after mandatory verification evidence passes.

## Definition of done

A feature is done only when its backend operation is real, authorization and validation are enforced, durable state and audit evidence are written, loading/error/empty UI states exist, relevant tests pass, documentation is updated, and `PROJECT_STATE.md` records actual results. Missing credentials must produce an honest unconfigured state.

## Implementation priorities

P0 order: foundation/auth/orgs/database; AI gateway and objective compiler; workforce/task DAG; durable queue/ledger/budget; GitHub and isolated execution; knowledge/verification; immutable factory versions; real baseline/candidate experiment; polished UI and deployment. Do not build P2 while the vertical slice is broken.

## Research references

Use the references and verified adaptations in `docs/RESEARCH.md`. Particularly: Symphony for issue orchestration, Entire for observable ledgers, OpenFeature/flagd for deterministic evaluation, GEPA for bounded reflective candidates, SWE-bench for execution-based evaluation, GraphRAG for provenance-aware retrieval, and PostgreSQL queue patterns for durable leasing.

## Prohibited shortcuts

No fabricated analytics, simulated production agents, fake endpoints, hardcoded results, unrestricted server shell, untrusted in-process execution, permanent LLM polling, hardcoded credentials, automatic escalation, automatic protected-branch merge, or claims of testing/deployment that did not occur. Fixtures must be labeled.

## Deployment constraints

Target Netlify with Netlify AI Gateway and Netlify Database. Scheduled functions discover bounded work; background functions run resumable control-plane steps. Repository execution is delegated to GitHub Actions or another isolated provider. Local development uses a user-supplied PostgreSQL connection and does not require Docker.

## Future agent procedure

Read this file and `PROJECT_STATE.md` first. Inspect current code and tests before editing. Preserve user work. Update migrations additively. After each meaningful milestone, update `PROJECT_STATE.md` with files, exact commands/results, limitations, credentials and the next step.
