# P0 implementation plan

## Milestone 1 — Foundation

Create the Next.js application, shared domain packages, PostgreSQL schema/migrations, auth, organization onboarding, public site, application shell and honest configuration health.

Acceptance: strict typecheck, unit tests, production build; membership is enforced server-side; Netlify Database adapter uses the current SDK.

## Milestone 2 — Objective to durable work

Implement AI Gateway adapter, structured objective compilation, task DAG validation/topological order, weighted capability matching, immutable employee configurations, budget reservation, durable jobs, outbox and execution ledger.

Acceptance: invalid/cyclic plans rejected; budget cannot oversubscribe; model results are schema validated; unconfigured gateway is explicit.

## Milestone 3 — Evidence-producing execution

Implement GitHub App/OAuth integration, webhook verification/deduplication, GitHub Actions dispatch/status/artifacts, JSONL/Entire-compatible ledger import, knowledge ingestion/search and verification plans/results.

Acceptance: exact repository/base commit captured; no server-side untrusted execution; required checks gate completion.

## Milestone 4 — Factory evolution

Implement immutable factory snapshots/hashes/diffs, deterministic experiment assignment, baseline/candidate benchmark execution, Pareto/guardrail decision, approval-bound promotion and rollback.

Acceptance: raw runs and sample sizes stored; worse/inconclusive candidates shown honestly; history retained after rollback.

## Milestone 5 — Product completion

Finish application views, SSE/cursor recovery, feature flags, audit/approvals, failure/security tests, Netlify functions/workflows, sample repository, deployment and reproducible demo.

Acceptance: end-to-end demonstration uses real configured services; missing credentials remain visible and no fixture is presented as measured production data.
