# Project state

Updated: 2026-12-08 (Asia/Calcutta)

## Completed

- Updated builder replies with white Geist text, preserved paragraph spacing, a short entrance animation for new replies, and a copy action. The chat path now requests plain text from inference providers while the workflow planner continues to validate structured plans. Expanded the greeting guard to cover longer social greetings in both modes.

- Separated builder conversation from explicit workflow planning. Chat accepts two-character prompts. Greetings get a local reply without provider calls, budget reservations, objectives, or tasks. Planning generates a model-derived, validated task DAG for review and records an immutable hashed snapshot. Version History links existing factory, workflow, artifact, agent-session and verification-commit records. Onboarding matches the black dashboard and the builder's top header is removed.

- Split the studio sidebar into an icon-only feature rail with hover/focus labels and a saved-chat list. Builder prompts and compiler replies are stored in private, per-user PostgreSQL history, with organization membership checks, request replay protection, and reloadable chat URLs. Narrowed the centered composer to 730px at desktop widths. Documented local Inkling 2 Small configuration and aligned the Tinker adapter with its text-only JSON enforcement behavior.

- Expanded Knowledge, Verification, Repositories, Approvals, Budget, and Settings into detailed dashboard pages backed by membership-scoped PostgreSQL queries. Knowledge supports plain-text notes and full-text passage search. Verification presents task requirements, plans, and recorded results separately. Budget shows account balances and ledger entries.

- Replaced the Sky Tear demo copy with Autera product copy. Signup requires explicit policy consent and stores its timestamp. The builder uses a black workspace with a centered empty-state composer, Enter to send, and up to seven visible lines before scrolling. Repositories, Knowledge, Verification, Budget, Approvals and Settings display real membership-scoped or account-scoped data. AI setup help covers local direct providers and Netlify Gateway activation.

- Moved organization setup into a standalone dark onboarding page with its own progress rail and three steps. The authenticated native form fallback still submits all setup fields to the existing organization API.

- Fixed organization creation before client hydration by giving onboarding a native POST action. The authenticated API accepts both form and JSON submissions, preserves idempotency, and reports slug collisions. The Next.js development allowlist now includes `127.0.0.1`.

- Unified onboarding and the authenticated application under the same StudioLayout. Workspace navigation remains available on small screens, and dashboard tables, cards, forms, and status messages share the builder’s dark theme. Organization creation returns to the builder. Unconnected sections explicitly report their integration state.

- Removed the fabricated dashboard greeting and bundled sample artifact. The conversation now starts empty. A user-selected HTML file can be opened, edited, previewed in a sandbox, copied or downloaded during the current page session. Objective compilation still uses the existing authenticated API.

- Updated the shared login and signup design to use the supplied `login.png` as an image-only desktop panel. The form panel uses a black background, white text and white buttons with black labels.

- Moved the @ prefix to the GitHub username field and replaced auth input focus rings with a background change. Signup and login now lead to the builder, with a native POST fallback that keeps credentials out of URLs. The builder has filterable workspace navigation, a compact conversation pane, and highlighted code in the artifact panel.

- Unified `/login` and `/signup` under the same AuthPage layout. Login exposes email and password. Signup collects full name, email, password, and an optional self-reported GitHub username. Migration `0003_github_username` stores the handle separately from verified OAuth identity.

- Made the Halden Sky Tear brief the default public landing page through a root rewrite to `apps/web/public/sky-tear.html`. The standalone page uses the seven supplied asset URLs, a custom WebGL shader, animated feature tabs and a reduced-motion fallback. The Next.js app uses a shared GSAP scroll setup and short builder entrance transitions.

- Inspected workspace: it was empty and not a Git repository.
- Read the supplied master specification and current Netlify documentation for AI Gateway, Database, Blobs and scheduled functions.
- Established product, architecture, security, database, testing and deployment instructions.
- Initialized the Git repository and strict TypeScript/Next.js 16.5.1 application.
- Built the responsive public site, architecture/research/docs pages, password and GitHub OAuth boundaries, organization onboarding, Mission Control, task, workforce, session and Evolution Lab views.
- Added Netlify Database connection handling and two production SQL migrations covering identity, organizations, repositories, immutable factory versions, employees, objectives/tasks/DAGs, durable jobs, sessions/events, artifacts, verification, knowledge, budgets, experiments, flags, approvals, audit, outbox, webhook deduplication, provenance and database invariants.
- Implemented task state transitions, DAG validation/topological sort, weighted workforce matching, deterministic rollout hashing, budget checks, RBAC/HMAC/redaction/SSRF/path controls, immutable factory hashing, experiment decisions, leased job acquisition/recovery and signed idempotent worker callbacks.
- Implemented structured objective compilation through Netlify AI Gateway with transactional estimated-budget reservation/reconciliation, idempotent replay, schema validation, cycle rejection, persisted tasks/events/outbox records and failure recovery.
- Implemented GitHub OAuth, signed/deduplicated GitHub webhook ingestion, approval-gated factory promotion/one-step rollback, scheduled expired-lease reconciliation and restricted GitHub Actions workflows.
- Added Netlify configuration, complete environment documentation and source-only lint configuration.
- Installed Netlify CLI 27.23.1, authenticated the CLI, created and linked the `autera-223` Netlify site, and initialized Netlify Database discovery.
- Created the local Netlify development database, corrected an unnecessary `pgcrypto` dependency, applied migrations `0001_initial` and `0002_invariants`, and verified 30 public tables with zero pending migrations.
- Rebuilt the public landing page around the supplied grass-automation reference while preserving Autera identity and the Next.js architecture: royal-blue editorial hero, viewport-scaled typography, interactive workflow dashboard, cursor tilt, draggable/zoomable steps with live connectors, publish/save states, shader-keyed grass hills, invented-logo marquee and three responsive interactive use-case scenes.
- Added a fixed same-origin `/api/media/wind` route because the supplied video lacks CORS headers; the route fetches only the specified upstream asset and makes its frames safe for browser WebGL sampling.
- Integrated the supplied login-page direction as a responsive shadcn-style UI with reusable Button/Input primitives, an animated Framer Motion brand panel, reduced-motion support, real email/password and GitHub authentication routes, and visibly disabled Google/Apple providers because those backends are not configured.
- Added an authenticated web-product builder at `/app/builder`: dark three-pane studio shell, project/chat navigation, real objective-compilation chat, responsive code/preview canvas, sandboxed starter preview, and working copy/download controls. Successful login now enters the builder directly.
- Changed the builder canvas to an artifact-driven interaction: generated artifact cards live inside assistant messages, the right Code/Preview panel is closed initially, and cards toggle the matching panel open or closed with an additional explicit close control.
- Generalized bounded inference behind an OpenAI-compatible provider factory with Netlify AI Gateway, OpenRouter and Thinking Machines Tinker profiles, provider-specific model fallbacks, safe server-only credentials, OpenRouter attribution headers, Tinker checkpoint support, health reporting and runtime schema validation.

## Files modified

- Application and routes under `apps/web`.
- Domain/integration code under `packages`.
- Migrations and scheduled function under `netlify`.
- CI and isolated verification workflows under `.github/workflows`.
- Required root and `docs/` documentation, environment and deployment configuration.

## Tests executed

- Verified the exact reported greeting and two related variants returned conversational replies in Plan workflow mode without creating tasks. A short live Tinker chat returned plain text and persisted its reply. Added eight greeting regression cases, including prompts that begin with a greeting but contain real work. Typecheck, lint, all 20 unit tests, and the production build passed.

- Applied `0006_builder_modes_and_workflow_revisions` locally. An authenticated smoke test sent `hi` in Chat and Plan modes, verified both were saved as Chat, and confirmed there were no tasks or budget entries. The initial factory appeared in Version History. Typecheck, lint, and 12 tests passed. No paid inference call was made during this check.

- Applied `0005_builder_chat_history` locally. A saved turn and provider-configuration error survived a reload, a repeated request returned the saved result, and a second account could neither read nor append to the private chat. Live Tinker inference was not run without credentials.

- Signed-in local smoke test rendered all six detailed pages. The native note form saved and indexed a test note, and PostgreSQL search returned it for a matching passage while excluding it for an unrelated query. Typecheck, lint, and all 12 tests passed.

- Applied `0004_signup_policy_acceptance` locally. Verified that signup rejects missing consent, accepted consent is read from PostgreSQL, and a newly created organization’s budget appears in the dashboard. The local landing and six scoped views returned successfully. No live AI request was made without provider credentials.

- Standalone onboarding rendered without the dashboard shell. Native setup created a test organization and redirected to its builder. Replay, duplicate-slug handling, typecheck, lint, 12 tests, and production build passed.

- Native local onboarding created a real test organization, redirected into its builder workspace, and reported a duplicate slug after an idempotent replay. The hot-reload WebSocket returned HTTP 101 for `127.0.0.1`.

- Shared workspace smoke test verified 14 authenticated routes. A synthetic local organization was created through the existing API and its name and Engineering Director appeared in Builder and Workforce. Typecheck, lint, and the 12 unit tests passed.

- Empty dashboard verification: typecheck and all 12 unit tests passed. An authenticated local dashboard response showed the HTML attachment control and no sample conversation or starter artifact.

- Signup-to-builder smoke test on Netlify Dev returned 201 and the authenticated dashboard returned 200. Native form login redirected to the dashboard. The running dev process uses a generated session secret and Netlify’s local database proxy.

- Auth form update: typecheck, lint, and all 12 tests passed. Both local routes returned the expected form fields, and Netlify applied `0003_github_username` to the local development database.

- Sky Tear and motion pass: `npm run typecheck`, `npm test` (12 tests), and `npm run build` passed. Inline JavaScript passed `node --check`. The local homepage returned HTTP 200 with Halden copy and the shader source. Browser visual QA was blocked by Windows sandbox startup.

- Environment: Node `v24.15.0`, npm `12.0.2`, Git `2.54.0`; PostgreSQL 18 accepts connections on port 5432 but requires a password.
- `npm run typecheck`: passed with no TypeScript errors.
- `npm run lint`: passed with no ESLint findings.
- `npm test`: passed, 1 file and 9 tests (state/DAG, workforce, flags, budget, RBAC/signatures, redaction, SSRF/traversal, factory immutability and experiment decisions).
- `npm run build`: passed; Next.js generated 25 static/dynamic routes.
- Landing redesign verification: strict typecheck passed, source lint passed with zero findings, and production build passed with 25 routes including `/api/media/wind`.
- Landing HTTP smoke: `/` returned 200 with the new headline; the wind media route returned 200 `video/mp4`, 2,912,226 bytes and immutable cache headers.
- Login redesign verification: strict typecheck, source lint and production build passed; `/login` returned 200 and contained the expected welcome text and GitHub authentication control.
- Product builder verification: typecheck and lint passed with zero findings; production build passed with 26 routes including `/app/builder`; the local route correctly returns an unauthenticated 307 redirect to `/login`.
- Multi-provider AI verification: typecheck and lint passed; 12 unit tests passed across two files, including OpenRouter/Tinker endpoint, header, auto-detection and model-resolution coverage; the production build passed after the provider integration.
- Landing visual browser QA: unavailable because the visible browser kernel failed twice during Windows sandbox startup. The Netlify Dev compiler recovered from transient hot-reload missing-file states and subsequent `/` requests returned 200.
- Local HTTP smoke: `/` returned 200 with expected landing content; `/api/v1/health` returned 200 and correctly reported database, AI Gateway, GitHub and Blobs as unconfigured.
- `npm install` audit: 528 packages, 0 reported vulnerabilities. npm blocked the optional `esbuild` install script under its install-script policy; the production build still passed.
- Browser visual QA: not completed because the visible browser kernel failed twice during Windows sandbox startup. No visual-pass claim is made.
- System PostgreSQL migration execution was not used because its password is unknown (`psql -w` returned `fe_sendauth: no password supplied`); Netlify's separate local database was created and migrated successfully instead.
- Local Netlify Database verification: `netlify database status --json` reports both migrations applied and none pending; a direct query reports 30 public tables. `/api/v1/health` through Netlify Dev reports the database configured and overall status operational.

## Known limitations

- This is a substantial foundation/vertical-slice control plane, not the complete P0 product.
- Migrations are applied to Netlify's real local PostgreSQL-compatible development database, but authenticated persistence flows still lack automated integration tests.
- Repository installation/listing, GitHub workflow dispatch/status collection, patch artifact ingestion, Netlify Blob persistence, document extraction/search and independent verification execution are not yet implemented.
- Experiment registry schema and decision logic exist, but candidate generation, benchmark dispatch and measured baseline/candidate comparison are not implemented. Actual benchmark sample size is 0 and there are no benchmark results.
- Generic empty-state views remain for knowledge, verification, budget, approvals and settings.
- No Playwright/end-to-end, PostgreSQL concurrency, RLS or full callback failure-injection suite exists yet.
- URL validation blocks literal private destinations, but production outbound fetching will also require DNS resolution/rebinding protection at connection time.
- GitHub Actions action references use maintained major tags rather than commit SHAs.
- A Netlify site exists at `https://autera-223.netlify.app`, but no production deploy was published. Hosted database provisioning failed with Netlify API `403 database feature not available for this account`; the team must move to a credit-based plan before production Database is available.

## Required credentials

See `docs/ENVIRONMENT.md`. Required for the next integration milestone: local `DATABASE_URL` (or Netlify Database), `AUTH_SECRET`, `CREDENTIAL_ENCRYPTION_KEY`, Netlify AI Gateway plus `AUTERA_PLANNING_MODEL`, GitHub OAuth/App/webhook credentials and worker callback/dispatch secrets. No secret values were provided or stored.

## Architectural decisions

- Single Next.js control-plane application with genuine package boundaries, not microservices.
- `@netlify/database` supplies the environment-specific production connection string; local development uses `DATABASE_URL`.
- Official OpenAI-compatible SDK calls route through Netlify AI Gateway variables.
- GitHub Actions is the first untrusted execution boundary.
- AI dollar consumption is explicitly recorded as a configured estimate when the provider reports tokens but no billable USD amount; it is never labeled provider-reported cost.
- Factory promotion requires owner/administrator authorization and an accepted experiment; rollback is intentionally limited to the active version's direct parent.

## Pending implementation

- Apply migrations and run PostgreSQL organization-isolation, lease-race, budget-race, webhook and callback integration tests.
- Complete GitHub App repository connection and isolated execution adapter, artifact storage and verification processing.
- Complete knowledge ingestion/retrieval and factory candidate/benchmark execution.
- Run a real baseline/candidate experiment, persist raw results and expose promotion controls.
- Add Playwright/browser QA, deployment verification and demonstration data generated by real execution.

## Next recommended step

Switch the Netlify team to a credit-based plan, retry `netlify deploy --prod --build`, then verify the production database branch. In parallel, add integration tests around organization isolation, transactional budget reservations and job leasing against the working local Netlify Database.
