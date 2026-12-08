# Security

Trust boundaries are the browser, Next.js control plane, AI providers, GitHub, blob storage and isolated workers. Repository text, documents, webhooks, model outputs and worker results are untrusted.

Controls: server-side RBAC and organization scoping; encrypted integration credentials; HMAC webhook/callback verification; idempotency; Zod validation; URL/private-network denial; normalized workspace paths; secret redaction; strict tool allowlists; budget and concurrency limits; immutable audit evidence; approval-bound high-risk actions.

The web runtime never executes repository commands. GitHub Actions workflows use minimal permissions, explicit dispatch inputs, timeouts, no `pull_request_target`, and no privileged secrets in untrusted steps. Model instructions cannot grant permissions.

Known initial limitation: application-layer tenant isolation is not a substitute for PostgreSQL row-level security; RLS is a planned defense-in-depth layer after scoped repositories and integration tests are established.
