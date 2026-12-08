# Architecture decisions

## ADR-001 — Modular monolith

Use one Next.js control plane with internal packages. This keeps transactional invariants local and avoids premature services while preserving adapter boundaries.

## ADR-002 — PostgreSQL durable queue

Use leased jobs, `SKIP LOCKED`, idempotency and an outbox. At-least-once is explicit; external effects reconcile rather than claim exactly-once.

## ADR-003 — External repository execution

GitHub Actions is the initial executor. Trusted local execution is opt-in development only and disabled in public production.

## ADR-004 — Immutable factory snapshots

Runs reference content-addressed snapshots. Promotion changes a pointer; rollback never rewrites history.

## ADR-005 — Evidence before optimization

Deterministic aggregation detects weaknesses before model-generated hypotheses. Security, permissions, audit and budget ceilings are excluded from candidate mutation.
