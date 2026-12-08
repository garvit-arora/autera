# Database

PostgreSQL is authoritative. Netlify production obtains a branch-aware connection through `@netlify/database`; local development uses `DATABASE_URL`.

Migrations are ordered SQL in `netlify/database/migrations`, the location used by Netlify Database tooling. Organization-owned tables carry `organization_id`; scoped repositories prevent accidental cross-tenant access. Append-only execution/audit data is never removed by factory rollback.

Concurrency-critical operations—job leasing, budget reservation and promotion—run in transactions with row locks or optimistic version checks. Search uses PostgreSQL full-text indexes; semantic retrieval is additive when an embedding provider/extension is configured.
