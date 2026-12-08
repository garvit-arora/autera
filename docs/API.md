# API

Route handlers live under `/api/v1`. All inputs and outputs use Zod schemas and structured errors.

- `GET /api/v1/health`: public process/configuration health; never exposes secrets.
- `POST /api/v1/auth/*`: authentication flows.
- `GET|POST /api/v1/organizations`: list/create authorized organizations.
- `POST /api/v1/objectives/compile`: persist and compile an objective.
- `GET /api/v1/tasks`: cursor-paginated tasks.
- `POST /api/v1/jobs/dispatch`: internal signed bounded dispatch.
- `GET /api/v1/events`: cursor-based execution events; SSE is an optional representation.
- `POST /api/v1/webhooks/github`: signature-verified, deduplicated webhook ingestion.
- `POST /api/v1/workers/callback`: signature-verified idempotent execution callback.
- `POST /api/v1/factory/promotions`: owner/administrator-authorized promotion or direct-parent rollback; promotion requires an accepted experiment.

Mutations accept or derive an idempotency key. Organization identifiers from clients are never sufficient authorization; membership is resolved from the authenticated principal.

Only routes backed by implemented domain operations exist. Experiment creation, repository management, knowledge and verification APIs remain pending rather than returning placeholder success.
